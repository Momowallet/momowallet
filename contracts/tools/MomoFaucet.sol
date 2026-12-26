// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC721Receiver} from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Momo Faucet
/// @notice Holds free NFTs from one ERC-721 collection and hands them out, a few per wallet,
///         so newcomers have something to try Momo with. The claimer pays only gas.
///         Claims need a short-lived pass signed by Momo (same idea as Binder passes) to keep bots out.
///         Two ways to stock it: (1) point it at a run of token ids sitting in a holder wallet that has
///         approved the faucet (no loading needed), or (2) load NFTs into the faucet itself.
///         The owner can take unclaimed NFTs back at any time. The faucet never holds ETH or tokens.
contract MomoFaucet is Ownable, IERC721Receiver, ReentrancyGuard {
    IERC721 public immutable nft;
    address public signer;
    uint256 public perWallet;
    bool public paused;

    uint256 public constant MAX_PASS_TIME = 1 hours;

    /// @notice Range mode: ids nextId .. endId-1 are handed out straight from `holder`.
    address public holder;
    uint256 public nextId;
    uint256 public endId;
    uint256 public constant MAX_SKIPS = 25;

    uint256[] private pool;
    mapping(uint256 => bool) private inPool;
    mapping(address => uint256) public claimed;
    mapping(address => uint256) public nonces;
    uint256 public totalClaimed;

    event Loaded(uint256 count, uint256 remaining);
    event RangeSet(address indexed holder, uint256 first, uint256 count);
    event Claimed(address indexed to, uint256 count, uint256 remaining);
    event Withdrawn(address indexed to, uint256 count, uint256 remaining);
    event SignerSet(address signer);
    event PerWalletSet(uint256 perWallet);
    event Paused(bool paused);

    constructor(address nft_, address signer_, uint256 perWallet_) Ownable(msg.sender) {
        require(nft_ != address(0) && nft_.code.length > 0, "bad collection");
        require(signer_ != address(0), "bad signer");
        require(perWallet_ > 0 && perWallet_ <= 50, "bad limit");
        nft = IERC721(nft_);
        signer = signer_;
        perWallet = perWallet_;
    }

    // ---------------------------------------------------------------- views

    function remaining() public view returns (uint256) {
        return pool.length + (endId - nextId);
    }

    function left(address who) public view returns (uint256) {
        uint256 c = claimed[who];
        return c >= perWallet ? 0 : perWallet - c;
    }

    /// @notice The message Momo signs for a pass. Bound to this faucet, chain, claimer, amount, deadline and nonce.
    function passHash(address who, uint256 qty, uint256 deadline) public view returns (bytes32) {
        return keccak256(abi.encodePacked("Momo Faucet pass", block.chainid, address(this), who, qty, deadline, nonces[who]));
    }

    // ---------------------------------------------------------------- claim

    /// @notice Claim `qty` free NFTs. Needs a pass from momowallet.app.
    function claim(uint256 qty, uint256 deadline, bytes calldata sig) external nonReentrant {
        require(!paused, "faucet is paused");
        require(qty > 0 && qty <= left(msg.sender), "over your limit");
        require(remaining() >= qty, "faucet is empty");
        require(block.timestamp <= deadline, "pass expired");
        require(deadline <= block.timestamp + MAX_PASS_TIME, "pass too long");
        bytes32 h = MessageHashUtils.toEthSignedMessageHash(passHash(msg.sender, qty, deadline));
        require(ECDSA.recover(h, sig) == signer, "claim on momowallet.app");
        nonces[msg.sender]++;
        claimed[msg.sender] += qty;
        totalClaimed += qty;
        for (uint256 i = 0; i < qty; i++) _give(msg.sender);
        emit Claimed(msg.sender, qty, remaining());
    }

    /// @dev Hand out one NFT: from the holder's range first, then from the faucet's own pool.
    ///      Ids the holder no longer has are skipped.
    function _give(address to) private {
        uint256 tries;
        while (nextId < endId && tries < MAX_SKIPS) {
            uint256 id = nextId++;
            tries++;
            try nft.transferFrom(holder, to, id) {
                return;
            } catch {}
        }
        require(pool.length > 0, "faucet is empty");
        uint256 pid = pool[pool.length - 1];
        pool.pop();
        inPool[pid] = false;
        nft.transferFrom(address(this), to, pid);
    }

    // ---------------------------------------------------------------- owner: stock

    /// @notice Range mode: hand out ids first .. first+count-1 straight from `holder_`'s wallet.
    ///         The holder must approve this faucet on the collection (setApprovalForAll). Nothing is moved now.
    ///         Set count to 0 to switch range mode off.
    function setRange(address holder_, uint256 first, uint256 count) external onlyOwner {
        require(count == 0 || holder_ != address(0), "bad holder");
        holder = holder_;
        nextId = first;
        endId = first + count;
        emit RangeSet(holder_, first, count);
    }

    /// @notice Pull NFTs from the owner's wallet into the faucet. Approve the faucet on the collection first.
    function load(uint256[] calldata ids) external onlyOwner {
        for (uint256 i = 0; i < ids.length; i++) {
            nft.transferFrom(msg.sender, address(this), ids[i]);
            _add(ids[i]);
        }
        emit Loaded(ids.length, pool.length);
    }

    /// @notice Same as load, for a run of ids: first, first+1, ... first+count-1.
    function loadRange(uint256 first, uint256 count) external onlyOwner {
        for (uint256 i = 0; i < count; i++) {
            nft.transferFrom(msg.sender, address(this), first + i);
            _add(first + i);
        }
        emit Loaded(count, pool.length);
    }

    /// @notice Register NFTs that were minted or sent straight to the faucet without a safe transfer.
    function adopt(uint256[] calldata ids) external onlyOwner {
        for (uint256 i = 0; i < ids.length; i++) {
            require(nft.ownerOf(ids[i]) == address(this), "faucet does not hold it");
            _add(ids[i]);
        }
        emit Loaded(ids.length, pool.length);
    }

    /// @notice Take unclaimed NFTs back out.
    function withdraw(uint256 count, address to) external onlyOwner {
        require(to != address(0), "bad address");
        if (count > pool.length) count = pool.length;
        for (uint256 i = 0; i < count; i++) {
            uint256 id = pool[pool.length - 1];
            pool.pop();
            inPool[id] = false;
            nft.transferFrom(address(this), to, id);
        }
        emit Withdrawn(to, count, pool.length);
    }

    /// @notice Rescue an NFT that is not in the pool (another collection, or one sent by mistake).
    function rescue(address token, uint256 id, address to) external onlyOwner {
        require(to != address(0), "bad address");
        require(token != address(nft) || !inPool[id], "use withdraw");
        IERC721(token).transferFrom(address(this), to, id);
    }

    // ---------------------------------------------------------------- owner: settings

    function setSigner(address s_) external onlyOwner {
        require(s_ != address(0), "bad signer");
        signer = s_;
        emit SignerSet(s_);
    }

    function setPerWallet(uint256 n) external onlyOwner {
        require(n > 0 && n <= 50, "bad limit");
        perWallet = n;
        emit PerWalletSet(n);
    }

    function setPaused(bool p) external onlyOwner {
        paused = p;
        emit Paused(p);
    }

    // ---------------------------------------------------------------- receiving

    /// @notice Safe transfers of the faucet's collection go straight into the pool. Other collections are refused.
    function onERC721Received(address, address, uint256 id, bytes calldata) external returns (bytes4) {
        require(msg.sender == address(nft), "wrong collection");
        _add(id);
        return IERC721Receiver.onERC721Received.selector;
    }

    function _add(uint256 id) private {
        if (!inPool[id]) {
            inPool[id] = true;
            pool.push(id);
        }
    }
}
