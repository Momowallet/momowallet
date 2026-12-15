// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/ERC721.sol";
import {ERC2981} from "@openzeppelin/contracts@5.0.2/token/common/ERC2981.sol";
import {Ownable} from "@openzeppelin/contracts@5.0.2/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts@5.0.2/access/Ownable2Step.sol";
import {Strings} from "@openzeppelin/contracts@5.0.2/utils/Strings.sol";
import {ECDSA} from "@openzeppelin/contracts@5.0.2/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts@5.0.2/utils/cryptography/MessageHashUtils.sol";

/// @title Pixel Momos
/// @notice 10,000 Pixel Momos. Given out by airdrop, and claimed on momowallet.app with a one-time pass
///         signed by Momo for every Stash switched on and every Binder made.
contract PixelMomos is ERC721, ERC2981, Ownable2Step {
    uint256 public constant MAX_SUPPLY = 10_000;
    uint256 public constant MAX_PER_CLAIM = 50;
    uint256 public constant MAX_PASS_TIME = 1 hours;

    uint256 public totalSupply;
    bool public claimOpen = true;
    address public signer;
    mapping(address => uint256) public nonces;
    mapping(address => uint256) public claimed;

    string private _base;
    string private _contract;

    event MetadataUpdate(uint256 _tokenId);
    event BatchMetadataUpdate(uint256 _fromTokenId, uint256 _toTokenId);
    event Claimed(address indexed to, uint256 qty, uint256 firstId);
    event Airdropped(uint256 fromId, uint256 toId);
    event SignerSet(address signer);

    constructor(string memory host, address signer_) ERC721("Pixel Momos", "PIXELMOMO") Ownable(msg.sender) {
        require(signer_ != address(0), "bad signer");
        signer = signer_;
        string memory root = string.concat(host, Strings.toHexString(address(this)), "/");
        _base = root;
        _contract = string.concat(root, "collection");
    }

    function _next(address to) private returns (uint256 id) {
        id = ++totalSupply;
        require(id <= MAX_SUPPLY, "all 10,000 are out");
        _mint(to, id);
    }

    // ---------- airdrop (owner) ----------
    /// @notice One Pixel Momo to each address. Works for wallets and Stashes (no receiver check).
    function airdrop(address[] calldata to) external onlyOwner {
        require(to.length > 0, "empty");
        uint256 first = totalSupply + 1;
        for (uint256 i; i < to.length; ++i) {
            require(to[i] != address(0), "zero address");
            _next(to[i]);
        }
        emit Airdropped(first, totalSupply);
    }

    // ---------- claim (pass from Momo) ----------
    function passHash(address minter, uint256 qty, uint256 deadline) public view returns (bytes32) {
        return keccak256(abi.encodePacked("Pixel Momo claim", block.chainid, address(this), minter, qty, deadline, nonces[minter]));
    }

    function claim(uint256 qty, uint256 deadline, bytes calldata sig) external returns (uint256 firstId) {
        require(claimOpen, "claim closed");
        require(qty > 0 && qty <= MAX_PER_CLAIM, "bad qty");
        require(block.timestamp <= deadline, "pass expired");
        require(deadline <= block.timestamp + MAX_PASS_TIME, "pass too long");
        bytes32 h = MessageHashUtils.toEthSignedMessageHash(passHash(msg.sender, qty, deadline));
        require(ECDSA.recover(h, sig) == signer, "claim on momowallet.app");
        ++nonces[msg.sender];
        claimed[msg.sender] += qty;
        firstId = totalSupply + 1;
        for (uint256 i; i < qty; ++i) _next(msg.sender);
        emit Claimed(msg.sender, qty, firstId);
    }

    // ---------- views ----------
    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        return string.concat(_base, Strings.toString(id));
    }

    function contractURI() external view returns (string memory) {
        return _contract;
    }

    function refresh(uint256 id) external {
        _requireOwned(id);
        emit MetadataUpdate(id);
    }

    // ---------- owner ----------
    function setSigner(address s_) external onlyOwner {
        require(s_ != address(0), "bad signer");
        signer = s_;
        emit SignerSet(s_);
    }

    function setClaimOpen(bool open) external onlyOwner {
        claimOpen = open;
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
