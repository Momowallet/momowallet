// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/IERC721.sol";
import {IERC1155} from "@openzeppelin/contracts@5.0.2/token/ERC1155/IERC1155.sol";
import {IERC20} from "@openzeppelin/contracts@5.0.2/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts@5.0.2/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts@5.0.2/utils/ReentrancyGuard.sol";

interface IERC6551Registry {
    function account(address implementation, bytes32 salt, uint256 chainId, address tokenContract, uint256 tokenId)
        external
        view
        returns (address);
}

/// @title Duffel
/// @notice Loads tokens, NFTs or ETH into the Stashes (ERC-6551 wallets) of many NFTs in one transaction.
/// It works for NFTs that are not minted yet: the Stash address is known in advance.
/// It only moves things FROM the caller, and only INTO Stashes. No owner, no admin, no upgrades, holds nothing.
/// @dev Something loaded for an NFT id that is never minted can never be taken out. The app must warn about this.
contract Duffel is ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC6551Registry public immutable registry;
    address public immutable implementation;

    event LoadedTokens(address indexed collection, address indexed by, address indexed token, uint256 stashes, uint256 total);
    event LoadedNFTs(address indexed collection, address indexed by, address indexed nft, uint256 count);
    event LoadedETH(address indexed collection, address indexed by, uint256 stashes, uint256 total);

    constructor(address registry_, address implementation_) {
        require(registry_.code.length > 0 && implementation_.code.length > 0, "not a contract");
        registry = IERC6551Registry(registry_);
        implementation = implementation_;
    }

    /// @notice The Stash address of an NFT, minted or not.
    function stashOf(address collection, uint256 id) public view returns (address) {
        return registry.account(implementation, bytes32(0), block.chainid, collection, id);
    }

    /// @notice The same amount of a token into every listed NFT's Stash.
    function loadTokenSame(address collection, address token, uint256[] calldata ids, uint256 amount) external nonReentrant {
        _check(collection, ids.length);
        require(amount > 0, "zero amount");
        for (uint256 i; i < ids.length; ++i) {
            IERC20(token).safeTransferFrom(msg.sender, stashOf(collection, ids[i]), amount);
        }
        emit LoadedTokens(collection, msg.sender, token, ids.length, amount * ids.length);
    }

    /// @notice A different amount of a token for each listed NFT.
    function loadToken(address collection, address token, uint256[] calldata ids, uint256[] calldata amounts) external nonReentrant {
        _check(collection, ids.length);
        require(ids.length == amounts.length, "length mismatch");
        uint256 total;
        for (uint256 i; i < ids.length; ++i) {
            require(amounts[i] > 0, "zero amount");
            total += amounts[i];
            IERC20(token).safeTransferFrom(msg.sender, stashOf(collection, ids[i]), amounts[i]);
        }
        emit LoadedTokens(collection, msg.sender, token, ids.length, total);
    }

    /// @notice nftIds[i] goes into the Stash of collection #ids[i].
    function loadNFTs(address collection, address nft, uint256[] calldata ids, uint256[] calldata nftIds) external nonReentrant {
        _check(collection, ids.length);
        require(ids.length == nftIds.length, "length mismatch");
        // An NFT inside its own Stash, or two NFTs of one collection inside each other, are locked for good.
        require(nft != collection, "same collection");
        for (uint256 i; i < ids.length; ++i) {
            require(!_ownedBy(collection, ids[i], stashOf(nft, nftIds[i])), "would loop");
            IERC721(nft).safeTransferFrom(msg.sender, stashOf(collection, ids[i]), nftIds[i]);
        }
        emit LoadedNFTs(collection, msg.sender, nft, ids.length);
    }

    /// @notice The same edition (ERC-1155, like Golden Knuckles) into every listed NFT's Stash.
    function loadEditionSame(address collection, address nft, uint256 editionId, uint256[] calldata ids, uint256 amount) external nonReentrant {
        _check(collection, ids.length);
        require(amount > 0, "zero amount");
        for (uint256 i; i < ids.length; ++i) {
            IERC1155(nft).safeTransferFrom(msg.sender, stashOf(collection, ids[i]), editionId, amount, "");
        }
        emit LoadedNFTs(collection, msg.sender, nft, ids.length);
    }

    /// @notice The same amount of ETH into every listed NFT's Stash. Send exactly amount x number of NFTs.
    function loadETHSame(address collection, uint256[] calldata ids, uint256 amount) external payable nonReentrant {
        _check(collection, ids.length);
        require(amount > 0, "zero amount");
        require(msg.value == amount * ids.length, "wrong ETH total");
        for (uint256 i; i < ids.length; ++i) {
            (bool ok, ) = stashOf(collection, ids[i]).call{value: amount}("");
            require(ok, "ETH send failed");
        }
        emit LoadedETH(collection, msg.sender, ids.length, msg.value);
    }

    function _check(address collection, uint256 n) private view {
        require(collection.code.length > 0, "not a collection");
        require(n > 0, "nothing to load");
    }

    /// @dev False when the NFT is not minted (ownerOf reverts).
    function _ownedBy(address collection, uint256 id, address who) private view returns (bool) {
        (bool ok, bytes memory r) = collection.staticcall(abi.encodeCall(IERC721.ownerOf, (id)));
        return ok && r.length == 32 && abi.decode(r, (address)) == who;
    }
}
