// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/ERC721.sol";
import {IERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/IERC721.sol";
import {ERC2981} from "@openzeppelin/contracts@5.0.2/token/common/ERC2981.sol";
import {Ownable} from "@openzeppelin/contracts@5.0.2/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts@5.0.2/access/Ownable2Step.sol";
import {Strings} from "@openzeppelin/contracts@5.0.2/utils/Strings.sol";

interface IERC6551Registry {
    function createAccount(address implementation, bytes32 salt, uint256 chainId, address tokenContract, uint256 tokenId) external returns (address);
    function account(address implementation, bytes32 salt, uint256 chainId, address tokenContract, uint256 tokenId) external view returns (address);
}

/// @title Binder v2 (MomoWallet)
/// @notice Every Binder is an NFT with its own ERC-6551 wallet. Whoever holds the Binder controls everything inside.
///         Sales are never blocked by this contract. The holder decides if and how long to bind (lock) the wallet,
///         using the wallet's own lock. Bound status is shown in the metadata.
contract BinderV2 is ERC721, ERC2981, Ownable2Step {
    IERC6551Registry public constant REGISTRY = IERC6551Registry(0x000000006551c19487814612e58FE06813775758);
    address public immutable implementation;

    uint256 public constant MAX_FEE = 0.01 ether;
    uint256 public constant maxPerTx = 10;

    uint256 public totalSupply;
    uint256 public mintFee;
    address public feeTo;
    bool public mintOpen = true;

    string private _base;
    string private _contract;

    mapping(uint256 => address[]) private _showC;
    mapping(uint256 => uint256[]) private _showT;

    event MetadataUpdate(uint256 _tokenId);
    event BatchMetadataUpdate(uint256 _fromTokenId, uint256 _toTokenId);
    event Showcase(uint256 indexed id, address[] contracts, uint256[] tokenIds);

    constructor(address implementation_, string memory host) ERC721("Binder", "BINDER") Ownable(msg.sender) {
        implementation = implementation_;
        string memory root = string.concat(host, Strings.toHexString(address(this)), "/");
        _base = root;
        _contract = string.concat(root, "collection");
        feeTo = msg.sender;
    }

    // ---------- mint ----------
    function mint(uint256 qty) external payable returns (uint256 firstId) {
        require(mintOpen, "mint closed");
        require(qty > 0 && qty <= maxPerTx, "bad qty");
        require(msg.value == mintFee * qty, "wrong fee");
        firstId = totalSupply + 1;
        for (uint256 i; i < qty; ++i) {
            uint256 id = ++totalSupply;
            _mint(msg.sender, id);
            REGISTRY.createAccount(implementation, bytes32(0), block.chainid, address(this), id);
        }
        if (msg.value > 0) {
            (bool ok, ) = payable(feeTo).call{value: msg.value}("");
            require(ok, "fee transfer failed");
        }
    }

    // ---------- views ----------
    function account(uint256 id) public view returns (address) {
        _requireOwned(id);
        return REGISTRY.account(implementation, bytes32(0), block.chainid, address(this), id);
    }

    function showcase(uint256 id) external view returns (address[] memory, uint256[] memory) {
        return (_showC[id], _showT[id]);
    }

    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        return string.concat(_base, Strings.toString(id));
    }

    function contractURI() external view returns (string memory) {
        return _contract;
    }

    // ---------- holder ----------
    /// @notice Pick 0, 1, 2, 3, 4, 6 or 9 NFTs that are inside this Binder to show on its picture.
    function setShowcase(uint256 id, address[] calldata c, uint256[] calldata t) external {
        require(ownerOf(id) == msg.sender, "not the holder");
        uint256 n = c.length;
        require(n == t.length, "length mismatch");
        require(n == 0 || n == 1 || n == 2 || n == 3 || n == 4 || n == 6 || n == 9, "pick 1,2,3,4,6 or 9");
        address wal = account(id);
        for (uint256 i; i < n; ++i) {
            address o;
            try IERC721(c[i]).ownerOf(t[i]) returns (address x) { o = x; } catch {}
            require(o == wal, "not inside this Binder");
        }
        _showC[id] = c;
        _showT[id] = t;
        emit Showcase(id, c, t);
        emit MetadataUpdate(id);
    }

    /// @notice Ask marketplaces to reload this Binder's picture and details.
    function refresh(uint256 id) external {
        _requireOwned(id);
        emit MetadataUpdate(id);
    }

    // ---------- safety ----------
    function _update(address to, uint256 id, address auth) internal override returns (address) {
        if (to != address(0)) {
            require(to != REGISTRY.account(implementation, bytes32(0), block.chainid, address(this), id), "Binder cannot go inside itself");
        }
        return super._update(to, id, auth);
    }

    // ---------- owner ----------
    function setFee(uint256 fee, address to) external onlyOwner {
        require(fee <= MAX_FEE, "fee too high");
        require(to != address(0), "bad fee address");
        mintFee = fee;
        feeTo = to;
    }

    function setMint(bool open) external onlyOwner {
        mintOpen = open;
    }

    function setRoyalty(address to, uint96 bps) external onlyOwner {
        require(bps <= 1000, "royalty max 10%");
        if (bps == 0) _deleteDefaultRoyalty();
        else _setDefaultRoyalty(to, bps);
    }

    function setBaseURI(string calldata b) external onlyOwner {
        _base = b;
        if (totalSupply > 0) emit BatchMetadataUpdate(1, totalSupply);
    }

    function setContractURI(string calldata c) external onlyOwner {
        _contract = c;
    }

    function supportsInterface(bytes4 i) public view override(ERC721, ERC2981) returns (bool) {
        return i == 0x49064906 || super.supportsInterface(i);
    }
}
