// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/IERC721.sol";
import {IERC20} from "@openzeppelin/contracts@5.0.2/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts@5.0.2/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts@5.0.2/utils/ReentrancyGuard.sol";

interface IBinderAccountOf {
    function account(uint256 id) external view returns (address);
}

/// @title MomoLoader
/// @notice Moves many NFTs and tokens into one of your own Binders in a single transaction.
/// It only ever moves things FROM the caller, and only INTO a Binder the caller holds.
/// No owner, no admin, no upgrades, holds nothing between calls.
contract MomoLoader is ReentrancyGuard {
    using SafeERC20 for IERC20;

    address public immutable binder;

    event Loaded(uint256 indexed id, address indexed by, uint256 nfts, uint256 tokens, uint256 eth);

    constructor(address binder_) {
        require(binder_.code.length > 0, "binder not a contract");
        binder = binder_;
    }

    function load(
        uint256 id,
        address[] calldata nftContracts,
        uint256[] calldata nftIds,
        address[] calldata tokens,
        uint256[] calldata amounts
    ) external payable nonReentrant {
        require(IERC721(binder).ownerOf(id) == msg.sender, "not your Binder");
        require(nftContracts.length == nftIds.length && tokens.length == amounts.length, "length mismatch");
        require(nftContracts.length + tokens.length > 0 || msg.value > 0, "nothing to load");
        address vault = IBinderAccountOf(binder).account(id);
        require(vault.code.length > 0, "Binder wallet not set up");

        for (uint256 i; i < nftContracts.length; ++i) {
            IERC721(nftContracts[i]).safeTransferFrom(msg.sender, vault, nftIds[i]);
        }
        for (uint256 i; i < tokens.length; ++i) {
            IERC20(tokens[i]).safeTransferFrom(msg.sender, vault, amounts[i]);
        }
        if (msg.value > 0) {
            (bool ok, ) = vault.call{value: msg.value}("");
            require(ok, "ETH send failed");
        }
        emit Loaded(id, msg.sender, nftContracts.length, tokens.length, msg.value);
    }
}
