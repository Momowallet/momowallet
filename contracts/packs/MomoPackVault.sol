// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/IERC721.sol";
import {IERC1155} from "@openzeppelin/contracts@5.0.2/token/ERC1155/IERC1155.sol";
import {IERC721Receiver} from "@openzeppelin/contracts@5.0.2/token/ERC721/IERC721Receiver.sol";
import {ERC1155Holder} from "@openzeppelin/contracts@5.0.2/token/ERC1155/utils/ERC1155Holder.sol";
import {MerkleProof} from "@openzeppelin/contracts@5.0.2/utils/cryptography/MerkleProof.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts@5.0.2/utils/ReentrancyGuard.sol";
import {Ownable2Step, Ownable} from "@openzeppelin/contracts@5.0.2/access/Ownable2Step.sol";

interface IArbSys {
    function arbBlockNumber() external view returns (uint256);
    function arbBlockHash(uint256 n) external view returns (bytes32);
}

interface IBinder {
    function ownerOf(uint256 id) external view returns (address);
    function account(uint256 id) external view returns (address);
}

/// @title Momo Pack Vault
/// @notice Sealed Binders whose contents stay a mystery until the holder opens them.
/// The prizes wait here, not inside the Binders, so nobody can peek on the explorer.
/// Two modes, picked by the creator:
///  - Random: each opened pack gets random prizes from the pool.
///  - Hidden: the creator assigns contents to each pack in secret (a Merkle root);
///    opening shows the proof, so the creator can't change it afterwards.
/// The creator picks when packs can open: right away, or from a date (a time lock).
/// Once a drop is sealed, nobody (not the creator, not the owner) can take prizes out
/// except by opening packs.
contract MomoPackVault is IERC721Receiver, ERC1155Holder, ReentrancyGuard, Ownable2Step {
    IArbSys internal constant ARB = IArbSys(address(100));

    uint256 public constant MAX_PER_PACK = 10;
    uint256 public constant MAX_BATCH = 200;
    uint256 public constant MIN_REVEAL_WAIT = 1 days;
    uint256 public constant MAX_REVEAL_WAIT = 365 days;
    uint256 internal constant WAIT_BLOCKS = 2;
    uint256 internal constant HASH_WINDOW = 250;

    struct Item {
        address c;
        uint256 id;
        uint256 amt; // 0 = ERC-721, otherwise ERC-1155 amount
    }

    struct Drop {
        address creator;
        address binder;
        uint32 perPack;
        uint32 packs;
        uint32 opened;
        bool hidden;
        bool sealed_;
        uint64 openFrom;
        uint64 revealWait; // hidden drops: how long after openFrom a holder may skip the reveal and open at random
        bytes32 root;
    }

    Drop[] internal _drops;
    mapping(uint256 => Item[]) internal _pool;
    mapping(uint256 => uint256) public left; // prizes not yet given out
    mapping(uint256 => mapping(uint256 => bool)) public usedItem; // hidden drops: pool index taken

    mapping(address => bool) public binderOk;
    mapping(address => mapping(uint256 => uint256)) internal _dropOf; // binder => id => dropId + 1
    mapping(address => mapping(uint256 => bool)) public isOpened;
    mapping(address => mapping(uint256 => uint256)) public pendingBlock; // arb block whose hash picks the prizes

    event DropCreated(uint256 indexed dropId, address indexed creator, address binder, bool hidden, uint256 perPack);
    event PacksAdded(uint256 indexed dropId, uint256[] ids);
    event ItemsAdded(uint256 indexed dropId, uint256 count);
    event DropSealed(uint256 indexed dropId, uint256 packs, uint256 prizes, uint64 openFrom, bytes32 root, uint64 revealWait);
    event DropCancelled(uint256 indexed dropId);
    event OpenRequested(address indexed binder, uint256 indexed id, uint256 hashBlock);
    event OpenExpired(address indexed binder, uint256 indexed id);
    event PackOpened(address indexed binder, uint256 indexed id, uint256 indexed dropId, address stash, Item[] items, bool random);
    event BinderSet(address binder, bool ok);
    event PrizeStuck(address token, uint256 id, uint256 amt, address to);

    constructor(address binder_) Ownable(msg.sender) {
        binderOk[binder_] = true;
        emit BinderSet(binder_, true);
    }

    // ---------------- creator ----------------

    function createDrop(address binder, uint256[] calldata packIds, uint256 perPack, bool hidden)
        external
        returns (uint256 dropId)
    {
        require(binderOk[binder], "Binder collection not allowed");
        require(perPack > 0 && perPack <= MAX_PER_PACK, "1 to 10 per pack");
        dropId = _drops.length;
        _drops.push();
        Drop storage d = _drops[dropId];
        d.creator = msg.sender;
        d.binder = binder;
        d.perPack = uint32(perPack);
        d.hidden = hidden;
        emit DropCreated(dropId, msg.sender, binder, hidden, perPack);
        _addPacks(dropId, packIds);
    }

    function addPacks(uint256 dropId, uint256[] calldata packIds) external {
        _addPacks(dropId, packIds);
    }

    function _addPacks(uint256 dropId, uint256[] calldata packIds) internal {
        Drop storage d = _editable(dropId);
        require(packIds.length <= MAX_BATCH, "too many at once");
        for (uint256 i; i < packIds.length; ++i) {
            uint256 id = packIds[i];
            require(IBinder(d.binder).ownerOf(id) == msg.sender, "you must hold every pack");
            require(_dropOf[d.binder][id] == 0 && !isOpened[d.binder][id], "pack already used");
            _dropOf[d.binder][id] = dropId + 1;
        }
        d.packs += uint32(packIds.length);
        emit PacksAdded(dropId, packIds);
    }

    /// @notice Pull prizes from the creator into the vault. Approve this contract first.
    function addItems(uint256 dropId, Item[] calldata items) external nonReentrant {
        _editable(dropId);
        require(items.length <= MAX_BATCH, "too many at once");
        Item[] storage pool = _pool[dropId];
        for (uint256 i; i < items.length; ++i) {
            Item calldata it = items[i];
            if (it.amt == 0) IERC721(it.c).transferFrom(msg.sender, address(this), it.id);
            else IERC1155(it.c).safeTransferFrom(msg.sender, address(this), it.id, it.amt, "");
            pool.push(it);
        }
        emit ItemsAdded(dropId, items.length);
    }

    /// @notice Lock the drop. Every prize is now tied to a pack and can only leave by opening.
    /// @param openFrom When packs can be opened. 0 or any past time = right away (as soon as someone holds one).
    /// @param root Hidden drops: Merkle root of leaves keccak256(abi.encode(vault, dropId, binder, packId, poolIndexes, salt)).
    /// @param revealWait Hidden drops only: safety net if the creator never gives a reveal. 1 to 365 days after openFrom.
    function seal(uint256 dropId, uint64 openFrom, bytes32 root, uint64 revealWait) external {
        Drop storage d = _editable(dropId);
        require(d.packs > 0, "add packs first");
        uint256 n = _pool[dropId].length;
        require(n == uint256(d.packs) * d.perPack, "prizes must equal packs x per pack");
        if (d.hidden) {
            require(root != bytes32(0), "hidden drop needs a root");
            require(revealWait >= MIN_REVEAL_WAIT && revealWait <= MAX_REVEAL_WAIT, "safety net: 1 to 365 days");
            d.revealWait = revealWait;
        } else {
            require(root == bytes32(0), "random drop has no root");
            require(revealWait == 0, "random drop has no safety net");
        }
        d.root = root;
        if (openFrom < block.timestamp) openFrom = uint64(block.timestamp);
        d.openFrom = openFrom;
        d.sealed_ = true;
        left[dropId] = n;
        emit DropSealed(dropId, d.packs, n, openFrom, root, d.revealWait);
    }

    /// @notice Before sealing only: give everything back to the creator and free the packs.
    function cancel(uint256 dropId, uint256[] calldata packIds) external nonReentrant {
        Drop storage d = _editable(dropId);
        for (uint256 i; i < packIds.length; ++i) {
            require(_dropOf[d.binder][packIds[i]] == dropId + 1, "not in this drop");
            delete _dropOf[d.binder][packIds[i]];
        }
        d.packs -= uint32(packIds.length);
        Item[] storage pool = _pool[dropId];
        while (pool.length > 0) {
            Item memory it = pool[pool.length - 1];
            pool.pop();
            _send(it, d.creator);
        }
        emit DropCancelled(dropId);
    }

    function _editable(uint256 dropId) internal view returns (Drop storage d) {
        require(dropId < _drops.length, "no such drop");
        d = _drops[dropId];
        require(msg.sender == d.creator, "only the creator");
        require(!d.sealed_, "drop is sealed");
    }

    // ---------------- opening: random ----------------

    /// @notice Step 1 for random packs (and hidden packs whose reveal never came).
    function requestOpen(address binder, uint256 id) external {
        (Drop storage d,) = _openable(binder, id);
        if (d.hidden) require(block.timestamp >= uint256(d.openFrom) + d.revealWait, "hidden pack: open with its reveal");
        uint256 p = pendingBlock[binder][id];
        require(p == 0 || ARB.arbBlockNumber() > p + HASH_WINDOW, "already opening");
        uint256 target = ARB.arbBlockNumber() + WAIT_BLOCKS;
        pendingBlock[binder][id] = target;
        emit OpenRequested(binder, id, target);
    }

    /// @notice Step 2: anyone can finish once the chosen block has passed.
    function finishOpen(address binder, uint256 id) external nonReentrant {
        uint256 target = pendingBlock[binder][id];
        require(target != 0, "not requested");
        uint256 nowB = ARB.arbBlockNumber();
        require(nowB > target, "wait a moment");
        if (nowB - target > HASH_WINDOW) {
            delete pendingBlock[binder][id];
            emit OpenExpired(binder, id);
            return;
        }
        (Drop storage d, uint256 dropId) = _dropFor(binder, id);
        bytes32 seed = keccak256(abi.encode(ARB.arbBlockHash(target), address(this), binder, id));
        delete pendingBlock[binder][id];
        isOpened[binder][id] = true;
        d.opened += 1;

        address stash = IBinder(binder).account(id);
        Item[] storage pool = _pool[dropId];
        Item[] memory got = new Item[](d.perPack);
        for (uint256 k; k < d.perPack; ++k) {
            uint256 r = uint256(keccak256(abi.encode(seed, k)));
            if (d.hidden) {
                uint256 n = pool.length;
                uint256 j = r % n;
                while (usedItem[dropId][j]) j = (j + 1) % n;
                usedItem[dropId][j] = true;
                got[k] = pool[j];
            } else {
                uint256 j = r % pool.length;
                got[k] = pool[j];
                pool[j] = pool[pool.length - 1];
                pool.pop();
            }
        }
        left[dropId] -= d.perPack;
        for (uint256 k; k < got.length; ++k) _send(got[k], stash);
        emit PackOpened(binder, id, dropId, stash, got, true);
    }

    // ---------------- opening: hidden ----------------

    /// @notice Open a hidden pack with the creator's reveal. If the creator broke the rules
    /// (a prize given to two packs), this pack gets random prizes from what is left instead.
    function openHidden(address binder, uint256 id, uint256[] calldata idx, bytes32 salt, bytes32[] calldata proof)
        external
        nonReentrant
    {
        (Drop storage d, uint256 dropId) = _openable(binder, id);
        require(d.hidden, "random pack: use requestOpen");
        require(pendingBlock[binder][id] == 0, "already opening");
        require(idx.length == d.perPack, "wrong number of prizes");
        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(address(this), dropId, binder, id, idx, salt))));
        require(MerkleProof.verifyCalldata(proof, d.root, leaf), "reveal does not match");

        isOpened[binder][id] = true;
        d.opened += 1;
        (Item[] memory got, bool clash) = _pickHidden(dropId, idx, keccak256(abi.encode(binder, id, leaf)));
        left[dropId] -= idx.length;
        address stash = IBinder(binder).account(id);
        for (uint256 k; k < got.length; ++k) _send(got[k], stash);
        emit PackOpened(binder, id, dropId, stash, got, clash);
    }

    function _pickHidden(uint256 dropId, uint256[] calldata idx, bytes32 mix)
        internal
        returns (Item[] memory got, bool clash)
    {
        Item[] storage pool = _pool[dropId];
        uint256 n = pool.length;
        for (uint256 k; k < idx.length; ++k) {
            require(idx[k] < n, "bad index");
            if (usedItem[dropId][idx[k]]) clash = true;
            for (uint256 m; m < k; ++m) if (idx[m] == idx[k]) clash = true;
        }
        got = new Item[](idx.length);
        if (!clash) {
            for (uint256 k; k < idx.length; ++k) {
                usedItem[dropId][idx[k]] = true;
                got[k] = pool[idx[k]];
            }
        } else {
            bytes32 seed = keccak256(abi.encode(ARB.arbBlockHash(ARB.arbBlockNumber() - 1), mix));
            for (uint256 k; k < idx.length; ++k) {
                uint256 j = uint256(keccak256(abi.encode(seed, k))) % n;
                while (usedItem[dropId][j]) j = (j + 1) % n;
                usedItem[dropId][j] = true;
                got[k] = pool[j];
            }
        }
    }

    // ---------------- shared ----------------

    function _dropFor(address binder, uint256 id) internal view returns (Drop storage d, uint256 dropId) {
        uint256 x = _dropOf[binder][id];
        require(x != 0, "not a sealed pack");
        dropId = x - 1;
        d = _drops[dropId];
    }

    function _openable(address binder, uint256 id) internal view returns (Drop storage d, uint256 dropId) {
        (d, dropId) = _dropFor(binder, id);
        require(d.sealed_, "drop not sealed yet");
        require(!isOpened[binder][id], "already opened");
        require(block.timestamp >= d.openFrom, "too early to open");
        require(IBinder(binder).ownerOf(id) == msg.sender, "only the pack holder");
    }

    /// @dev A prize whose token refuses to move is skipped (and logged) so it can never block a pack.
    function _send(Item memory it, address to) internal {
        if (it.amt == 0) {
            try IERC721(it.c).safeTransferFrom(address(this), to, it.id) {} catch { emit PrizeStuck(it.c, it.id, it.amt, to); }
        } else {
            try IERC1155(it.c).safeTransferFrom(address(this), to, it.id, it.amt, "") {} catch { emit PrizeStuck(it.c, it.id, it.amt, to); }
        }
    }

    // ---------------- reads ----------------

    function dropCount() external view returns (uint256) {
        return _drops.length;
    }

    function drop(uint256 dropId) external view returns (Drop memory) {
        return _drops[dropId];
    }

    /// @notice The full prize list of a drop (what could be inside). Public, like a pack checklist.
    function poolOf(uint256 dropId) external view returns (Item[] memory) {
        return _pool[dropId];
    }

    /// @notice 0 = not a pack, 1 = sealed (unopened), 2 = opening, 3 = opened.
    function packState(address binder, uint256 id) external view returns (uint8 state, uint256 dropId) {
        uint256 x = _dropOf[binder][id];
        if (x == 0) return (0, 0);
        dropId = x - 1;
        if (isOpened[binder][id]) return (3, dropId);
        if (pendingBlock[binder][id] != 0) return (2, dropId);
        return (1, dropId);
    }

    // ---------------- owner (no power over prizes) ----------------

    function setBinder(address binder, bool ok) external onlyOwner {
        binderOk[binder] = ok;
        emit BinderSet(binder, ok);
    }

    function onERC721Received(address, address, uint256, bytes calldata) external pure returns (bytes4) {
        return IERC721Receiver.onERC721Received.selector;
    }
}
