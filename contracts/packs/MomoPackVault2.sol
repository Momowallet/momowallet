// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/IERC721.sol";
import {IERC1155} from "@openzeppelin/contracts@5.0.2/token/ERC1155/IERC1155.sol";
import {IERC20} from "@openzeppelin/contracts@5.0.2/token/ERC20/IERC20.sol";
import {IERC721Receiver} from "@openzeppelin/contracts@5.0.2/token/ERC721/IERC721Receiver.sol";
import {ERC1155Holder} from "@openzeppelin/contracts@5.0.2/token/ERC1155/utils/ERC1155Holder.sol";
import {MerkleProof} from "@openzeppelin/contracts@5.0.2/utils/cryptography/MerkleProof.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts@5.0.2/utils/ReentrancyGuard.sol";
import {Ownable2Step, Ownable} from "@openzeppelin/contracts@5.0.2/access/Ownable2Step.sol";
import {MomoDrandVerifier} from "./MomoDrandVerifier.sol";

interface IArbSys {
    function arbBlockNumber() external view returns (uint256);
    function arbBlockHash(uint256 n) external view returns (bytes32);
}

interface IBinder {
    function ownerOf(uint256 id) external view returns (address);
    function account(uint256 id) external view returns (address);
    function transferFrom(address from, address to, uint256 id) external;
}

interface IBinderWallets {
    function idOfWallet(address w) external view returns (uint256);
}

interface IBinderNumber {
    function numberOf(uint256 idOrToken) external view returns (uint256);
}

/// @notice drand quicknet signature check. Returns (true, randomness) for a valid round signature.
interface IDrandVerifier {
    function randomnessIfValid(uint64 round, bytes calldata signature) external view returns (bool, bytes32);
}

/// @title Momo Pack Vault v2 (Mystery Binders)
/// @notice Sealed Binders whose prizes wait here until the pack is opened.
///  - To open, the holder SENDS the pack Binder to this vault. It stays here, locked, until its
///    prizes are delivered, then goes straight back to the holder with the prizes in its wallet.
///    While opening, the pack can't be sold, moved, cancelled or re-opened.
///  - Random packs use drand (League of Entropy): a round about 30 seconds after the open,
///    unknown to everyone when the open is recorded. Anyone can deliver it, at any time. No expiry.
///    Packs of a drop are settled in the order they were opened, so finishing order can't be gamed.
///  - Hidden packs: the creator assigns prizes in secret (Merkle root). Opening checks the proof.
///  - The creator's open date doubles as a public check window: everyone can inspect the prize
///    pool before the first pack can open.
/// Once a drop is sealed, nobody (creator or owner) can take prizes out except by opening packs.
contract MomoPackVault2 is IERC721Receiver, ERC1155Holder, ReentrancyGuard, Ownable2Step {
    IArbSys internal constant ARB = IArbSys(address(100));

    uint256 public constant MAX_PER_PACK = 25;
    uint256 public constant MAX_BATCH = 200;
    uint256 public constant MIN_REVEAL_WAIT = 1 days;
    uint256 public constant MAX_REVEAL_WAIT = 365 days;

    // drand quicknet
    uint256 public constant DRAND_GENESIS = 1692803367;
    uint256 public constant DRAND_PERIOD = 3;
    uint256 public constant DRAW_DELAY = 30;
    /// @notice If no drand round is delivered this long after its time, anyone may use the backup draw.
    uint256 public constant FALLBACK_DELAY = 30 days;
    uint256 internal constant FB_WAIT_BLOCKS = 2;
    uint256 internal constant FB_WINDOW = 240;
    /// @notice A missed backup can be triggered again after this long.
    uint256 public constant FB_COOLDOWN = 1 days;
    /// @notice Most prizes one drop can hold.
    uint256 public constant MAX_POOL = 5000;
    /// @dev Gas given to one prize hand-over. A prize token can never burn more than this, so a
    /// bad token cannot block a pack; if it needs more, the prize waits in claim().
    uint256 internal constant SEND_GAS = 500_000;

    IDrandVerifier public immutable drand;

    struct Item {
        address c;
        uint256 id;
        uint256 amt; // 0 = ERC-721, otherwise ERC-1155 amount (or ERC-20 amount when id == TOKEN)
    }

    /// @notice An Item whose id is TOKEN is an ERC-20 prize: `c` is the token, `amt` the amount.
    uint256 public constant TOKEN = type(uint256).max;

    struct Drop {
        address creator;
        address binder;
        uint32 perPack;
        uint32 packs;
        uint32 opened;
        bool hidden;
        bool sealed_;
        uint64 openFrom;
        uint64 revealWait;
        bytes32 root;
    }

    struct Pending {
        address opener; // gets the pack back
        uint256 token; // the pack's token number as it arrived
        uint64 round; // drand round that decides it
        uint64 fbBlock; // backup: block whose hash decides it (0 = not triggered)
        uint64 fbUntil; // backup must finish by this block
        uint64 fbNext; // backup can be triggered again from this time
    }

    Drop[] internal _drops;
    mapping(uint256 => Item[]) internal _pool;
    mapping(uint256 => uint256) public left;
    mapping(uint256 => mapping(uint256 => bool)) public usedItem; // hidden drops: pool index taken

    mapping(address => bool) public binderOk;
    mapping(address => mapping(uint256 => uint256)) internal _dropOf; // binder => Binder number => dropId + 1
    mapping(address => mapping(uint256 => bool)) public isOpened;
    mapping(address => mapping(uint256 => Pending)) public pending;

    // Random opens of one drop are settled strictly in the order they were opened, so nobody can
    // change their prizes by choosing when, or in which order, packs are finished.
    mapping(uint256 => uint256[]) internal _queue; // dropId => pack numbers, in open order
    mapping(uint256 => uint256) public queueHead;

    // Anything the vault could not hand over (token paused, receiver refused) waits here for its owner.
    mapping(address => mapping(uint256 => address)) public owed721; // token => id => who can claim it
    mapping(address => mapping(uint256 => mapping(address => uint256))) public owed1155; // token => id => who => amount
    mapping(address => address) public owedVia; // who => Binder collection, when `who` may be a Binder's own wallet

    event DropCreated(uint256 indexed dropId, address indexed creator, address binder, bool hidden, uint256 perPack);
    event PacksAdded(uint256 indexed dropId, uint256[] ids);
    event ItemsAdded(uint256 indexed dropId, uint256 count);
    event DropSealed(uint256 indexed dropId, uint256 packs, uint256 prizes, uint64 openFrom, bytes32 root, uint64 revealWait);
    event DropCancelled(uint256 indexed dropId);
    event OpenStarted(address indexed binder, uint256 indexed id, address indexed opener, uint64 round);
    event BackupTriggered(address indexed binder, uint256 indexed id, uint64 block_, uint64 until);
    event PackOpened(address indexed binder, uint256 indexed id, uint256 indexed dropId, address stash, Item[] items, uint8 how);
    event BinderSet(address binder, bool ok);
    event Owed(address indexed who, address token, uint256 id, uint256 amt);
    event Claimed(address indexed who, address token, uint256 id, uint256 amt, address to);

    constructor(address binder_, address drand_) Ownable(msg.sender) {
        // address(0) = deploy Momo's own drand quicknet checker in the same transaction
        drand = IDrandVerifier(drand_ == address(0) ? address(new MomoDrandVerifier()) : drand_);
        binderOk[binder_] = true;
        emit BinderSet(binder_, true);
    }

    // ---------------- creator ----------------

    function createDrop(address binder, uint256[] calldata packIds, uint256 perPack, bool hidden)
        external
        nonReentrant
        returns (uint256 dropId)
    {
        require(binderOk[binder], "Binder collection not allowed");
        require(perPack > 0 && perPack <= MAX_PER_PACK, "1 to 25 per pack");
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

    function addPacks(uint256 dropId, uint256[] calldata packIds) external nonReentrant {
        _addPacks(dropId, packIds);
    }

    function _addPacks(uint256 dropId, uint256[] calldata packIds) internal {
        Drop storage d = _editable(dropId);
        require(packIds.length <= MAX_BATCH, "too many at once");
        for (uint256 i; i < packIds.length; ++i) {
            uint256 n = _num(d.binder, packIds[i]);
            require(IBinder(d.binder).ownerOf(n) == msg.sender, "you must hold every pack");
            require(_dropOf[d.binder][n] == 0 && !isOpened[d.binder][n], "pack already used");
            _dropOf[d.binder][n] = dropId + 1;
        }
        d.packs += uint32(packIds.length);
        emit PacksAdded(dropId, packIds);
    }

    /// @notice Pull prizes from the creator into the vault. Approve this contract first.
    function addItems(uint256 dropId, Item[] calldata items) external nonReentrant {
        _editable(dropId);
        require(items.length <= MAX_BATCH, "too many at once");
        Item[] storage pool = _pool[dropId];
        require(pool.length + items.length <= MAX_POOL, "drop is full");
        for (uint256 i; i < items.length; ++i) {
            Item calldata it = items[i];
            if (it.amt == 0) {
                // The creator must really hold it, and it must really arrive. Stops a prize that is
                // already in the vault (for any drop) from being listed a second time.
                require(IERC721(it.c).ownerOf(it.id) == msg.sender, "you must hold every prize");
                IERC721(it.c).transferFrom(msg.sender, address(this), it.id);
                require(IERC721(it.c).ownerOf(it.id) == address(this), "prize did not arrive");
                if (owed721[it.c][it.id] != address(0)) delete owed721[it.c][it.id]; // stale claim
            } else if (it.id == TOKEN) {
                // ERC-20 prize. The full amount must arrive (fee-on-transfer tokens are refused).
                uint256 b0 = IERC20(it.c).balanceOf(address(this));
                _call20(it.c, abi.encodeCall(IERC20.transferFrom, (msg.sender, address(this), it.amt)));
                require(IERC20(it.c).balanceOf(address(this)) == b0 + it.amt, "prize did not arrive");
            } else {
                uint256 before = IERC1155(it.c).balanceOf(address(this), it.id);
                IERC1155(it.c).safeTransferFrom(msg.sender, address(this), it.id, it.amt, "");
                require(IERC1155(it.c).balanceOf(address(this), it.id) == before + it.amt, "prize did not arrive");
            }
            pool.push(it);
        }
        emit ItemsAdded(dropId, items.length);
    }

    /// @notice Lock the drop. Every prize is now tied to a pack and can only leave by opening.
    /// @param openFrom First moment a pack can open. 0 / past = right away. A future date is both a
    ///        time lock and a public check window: the full prize pool is visible before anyone opens.
    /// @param root Hidden drops: Merkle root of leaves keccak256(keccak256(abi.encode(vault, dropId, binder, packNumber, poolIndexes, salt))).
    /// @param revealWait Hidden drops only: if the creator never gives a reveal, the holder may open at random this long after openFrom (1 to 365 days).
    function seal(uint256 dropId, uint64 openFrom, bytes32 root, uint64 revealWait) external nonReentrant {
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
            uint256 n = _num(d.binder, packIds[i]);
            require(_dropOf[d.binder][n] == dropId + 1, "not in this drop");
            delete _dropOf[d.binder][n];
        }
        d.packs -= uint32(packIds.length);
        Item[] storage pool = _pool[dropId];
        while (pool.length > 0) {
            Item memory it = pool[pool.length - 1];
            pool.pop();
            _send(it, d.creator, d.creator);
        }
        emit DropCancelled(dropId);
    }

    function _editable(uint256 dropId) internal view returns (Drop storage d) {
        require(dropId < _drops.length, "no such drop");
        d = _drops[dropId];
        require(msg.sender == d.creator, "only the creator");
        require(!d.sealed_, "drop is sealed");
    }

    // ---------------- opening: send the pack here ----------------

    /// @notice Open a pack by sending it here with safeTransferFrom.
    /// data empty            -> random open (random drops; hidden drops only after the safety net)
    /// data = abi.encode(uint256[] poolIndexes, bytes32 salt, bytes32[] proof) -> hidden open
    function onERC721Received(address, address from, uint256 tokenId, bytes calldata data)
        external
        nonReentrant
        returns (bytes4)
    {
        address binder = msg.sender;
        require(binderOk[binder], "not a pack");
        uint256 n = _num(binder, tokenId);
        (Drop storage d, uint256 dropId) = _dropFor(binder, n);
        require(d.sealed_, "drop not sealed yet");
        require(!isOpened[binder][n], "already opened");
        require(pending[binder][n].opener == address(0), "already opening");
        require(block.timestamp >= d.openFrom, "too early to open");
        if (owed721[binder][tokenId] != address(0)) delete owed721[binder][tokenId]; // stale claim

        if (data.length == 0) {
            if (d.hidden) require(block.timestamp >= uint256(d.openFrom) + d.revealWait, "hidden pack: open with its reveal");
            _startRandom(binder, n, tokenId, from, dropId);
        } else {
            require(d.hidden, "random pack: send with no data");
            _openHidden(binder, n, tokenId, from, dropId, data);
        }
        return IERC721Receiver.onERC721Received.selector;
    }


    function _openHidden(address binder, uint256 n, uint256 tokenId, address from, uint256 dropId, bytes calldata data)
        internal
    {
        Drop storage d = _drops[dropId];
        (uint256[] memory idx, bytes32 salt, bytes32[] memory proof) = abi.decode(data, (uint256[], bytes32, bytes32[]));
        require(idx.length == d.perPack, "wrong number of prizes");
        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(address(this), dropId, binder, n, idx, salt))));
        require(MerkleProof.verify(proof, d.root, leaf), "reveal does not match");
        if (_hiddenClash(dropId, idx)) {
            // The creator gave a prize to two packs: this pack gets random unused prizes instead.
            _startRandom(binder, n, tokenId, from, dropId);
            return;
        }
        isOpened[binder][n] = true;
        d.opened += 1;
        Item[] storage pool = _pool[dropId];
        Item[] memory got = new Item[](idx.length);
        for (uint256 k; k < idx.length; ++k) {
            usedItem[dropId][idx[k]] = true;
            got[k] = pool[idx[k]];
        }
        left[dropId] -= idx.length;
        _deliver(binder, n, tokenId, from, dropId, got, 1);
    }

    function _startRandom(address binder, uint256 n, uint256 tokenId, address opener, uint256 dropId) internal {
        uint64 r = uint64(roundAtOrAfter(block.timestamp + DRAW_DELAY));
        pending[binder][n] = Pending({opener: opener, token: tokenId, round: r, fbBlock: 0, fbUntil: 0, fbNext: 0});
        _queue[dropId].push(n);
        emit OpenStarted(binder, n, opener, r);
    }

    /// @notice Deliver a random pack with its drand round signature. Anyone can call, any time.
    /// Packs of one drop are delivered in the order they were opened (see nextUp).
    function finishOpen(address binder, uint256 id, bytes calldata signature) external nonReentrant {
        uint256 n = _num(binder, id);
        Pending storage p = pending[binder][n];
        require(p.opener != address(0), "not opening");
        _requireNext(binder, n);
        require(!_backupLive(p), "backup draw in progress");
        (bool ok, bytes32 rnd) = drand.randomnessIfValid(p.round, signature);
        require(ok, "not a valid drand signature for this round");
        _finishRandom(binder, n, rnd, 0);
    }

    /// @notice Backup if nobody delivers drand for 30 days after the round. If its short window is
    /// missed it can be triggered again a day later, so a pack can never be left stuck.
    function triggerBackup(address binder, uint256 id) external nonReentrant {
        uint256 n = _num(binder, id);
        Pending storage p = pending[binder][n];
        require(p.opener != address(0), "not opening");
        _requireNext(binder, n);
        require(!_backupLive(p), "backup draw in progress");
        require(block.timestamp >= p.fbNext, "backup was tried, wait a day");
        require(block.timestamp >= roundTime(p.round) + FALLBACK_DELAY, "wait 30 days after the round");
        uint256 b = ARB.arbBlockNumber();
        p.fbNext = uint64(block.timestamp + FB_COOLDOWN);
        p.fbBlock = uint64(b + FB_WAIT_BLOCKS);
        p.fbUntil = uint64(b + FB_WAIT_BLOCKS + FB_WINDOW);
        emit BackupTriggered(binder, n, p.fbBlock, p.fbUntil);
    }

    /// @notice Finish a triggered backup inside its window. Afterwards only drand can settle it.
    function finishBackup(address binder, uint256 id) external nonReentrant {
        uint256 n = _num(binder, id);
        Pending storage p = pending[binder][n];
        require(p.opener != address(0), "not opening");
        _requireNext(binder, n);
        require(_backupLive(p), "no backup in progress");
        uint256 b = ARB.arbBlockNumber();
        require(b > p.fbBlock, "wait a moment");
        _finishRandom(binder, n, ARB.arbBlockHash(p.fbBlock), 2);
    }

    function _requireNext(address binder, uint256 n) internal view {
        (, uint256 dropId) = _dropFor(binder, n);
        require(_queue[dropId][queueHead[dropId]] == n, "finish earlier packs first");
    }

    function _backupLive(Pending storage p) internal view returns (bool) {
        return p.fbBlock != 0 && ARB.arbBlockNumber() <= p.fbUntil;
    }

    function _finishRandom(address binder, uint256 n, bytes32 rnd, uint8 how) internal {
        Pending memory p = pending[binder][n];
        delete pending[binder][n];
        (Drop storage d, uint256 dropId) = _dropFor(binder, n);
        queueHead[dropId] += 1;
        isOpened[binder][n] = true;
        d.opened += 1;
        bytes32 seed = keccak256(abi.encode(rnd, block.chainid, address(this), binder, n));
        Item[] storage pool = _pool[dropId];
        Item[] memory got = new Item[](d.perPack);
        for (uint256 k; k < d.perPack; ++k) {
            uint256 r = uint256(keccak256(abi.encode(seed, k)));
            if (d.hidden) {
                uint256 sz = pool.length;
                uint256 j = r % sz;
                while (usedItem[dropId][j]) j = (j + 1) % sz;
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
        _deliver(binder, n, p.token, p.opener, dropId, got, how);
    }

    function _deliver(address binder, uint256 n, uint256 tokenId, address to, uint256 dropId, Item[] memory got, uint8 how)
        internal
    {
        address stash = IBinder(binder).account(n);
        owedVia[to] = binder;
        for (uint256 k; k < got.length; ++k) _send(got[k], stash, to);
        // The pack goes back to its opener. If that cannot happen right now, the opener can claim it.
        require(gasleft() > 250_000, "send more gas");
        try IBinder(binder).transferFrom(address(this), to, tokenId) {} catch {
            owed721[binder][tokenId] = to;
            emit Owed(to, binder, tokenId, 0);
        }
        emit PackOpened(binder, n, dropId, stash, got, how);
    }

    function _hiddenClash(uint256 dropId, uint256[] memory idx) internal view returns (bool) {
        uint256 sz = _pool[dropId].length;
        for (uint256 k; k < idx.length; ++k) {
            require(idx[k] < sz, "bad index");
            if (usedItem[dropId][idx[k]]) return true;
            for (uint256 m; m < k; ++m) if (idx[m] == idx[k]) return true;
        }
        return false;
    }

    // ---------------- shared ----------------

    /// @dev Binder number behind a token number (new Binder contract renumbers on each Bind).
    function _num(address binder, uint256 tokenId) internal view returns (uint256) {
        try IBinderNumber(binder).numberOf(tokenId) returns (uint256 n) {
            return n;
        } catch {
            return tokenId;
        }
    }

    function _dropFor(address binder, uint256 n) internal view returns (Drop storage d, uint256 dropId) {
        uint256 x = _dropOf[binder][n];
        require(x != 0, "not a sealed pack");
        dropId = x - 1;
        d = _drops[dropId];
    }

    /// @dev A prize that cannot be handed over right now never blocks a pack and is never lost:
    /// it is kept for `claimer`, who can collect it with claim().
    function _send(Item memory it, address to, address claimer) internal {
        // Enough gas must be on hand, so nobody can make a hand-over fail by sending too little.
        require(gasleft() > SEND_GAS + 60_000, "send more gas");
        if (it.amt == 0) {
            try IERC721(it.c).safeTransferFrom{gas: SEND_GAS}(address(this), to, it.id) {} catch {
                owed721[it.c][it.id] = claimer;
                emit Owed(claimer, it.c, it.id, 0);
            }
        } else if (it.id == TOKEN) {
            (bool ok, bytes memory ret) = it.c.call{gas: SEND_GAS}(abi.encodeCall(IERC20.transfer, (to, it.amt)));
            if (!ok || (ret.length != 0 && (ret.length != 32 || abi.decode(ret, (uint256)) != 1)) || (ret.length == 0 && it.c.code.length == 0)) {
                owed1155[it.c][TOKEN][claimer] += it.amt;
                emit Owed(claimer, it.c, TOKEN, it.amt);
            }
        } else {
            try IERC1155(it.c).safeTransferFrom{gas: SEND_GAS}(address(this), to, it.id, it.amt, "") {} catch {
                owed1155[it.c][it.id][claimer] += it.amt;
                emit Owed(claimer, it.c, it.id, it.amt);
            }
        }
    }

    /// @dev ERC-20 call that accepts tokens returning true or nothing, and reverts otherwise.
    function _call20(address t, bytes memory data) internal {
        require(t.code.length > 0, "not a token");
        (bool ok, bytes memory ret) = t.call(data);
        require(ok && (ret.length == 0 || (ret.length == 32 && abi.decode(ret, (uint256)) == 1)), "token transfer failed");
    }

    /// @notice Collect things the vault could not hand over earlier (see owed721 / owed1155).
    /// `who` is the address they are kept for. Only `who` can call this, or, when `who` is a
    /// Binder's own wallet (a pack opened from inside another Binder), the person holding that Binder.
    function claim(Item[] calldata items, address who, address to) external nonReentrant {
        require(to != address(0) && to != address(this), "bad address");
        require(msg.sender == who || msg.sender == _rootOf(owedVia[who], who), "not yours to claim");
        for (uint256 i; i < items.length; ++i) {
            Item calldata it = items[i];
            if (it.amt == 0) {
                require(owed721[it.c][it.id] == who, "not yours to claim");
                delete owed721[it.c][it.id];
                IERC721(it.c).transferFrom(address(this), to, it.id);
            } else {
                require(owed1155[it.c][it.id][who] >= it.amt, "not yours to claim");
                owed1155[it.c][it.id][who] -= it.amt;
                if (it.id == TOKEN) _call20(it.c, abi.encodeCall(IERC20.transfer, (to, it.amt)));
                else IERC1155(it.c).safeTransferFrom(address(this), to, it.id, it.amt, "");
            }
            emit Claimed(who, it.c, it.id, it.amt, to);
        }
    }

    /// @dev The person at the top: follows Binder wallets up to whoever holds the outermost Binder.
    function _rootOf(address binder, address a) internal view returns (address) {
        if (binder == address(0)) return a;
        for (uint256 i; i < 32; ++i) {
            uint256 k;
            try IBinderWallets(binder).idOfWallet(a) returns (uint256 x) { k = x; } catch { return a; }
            if (k == 0) return a;
            try IBinder(binder).ownerOf(k) returns (address o) { a = o; } catch { return address(0); }
        }
        return address(0);
    }

    // ---------------- reads ----------------

    function roundAtOrAfter(uint256 t) public pure returns (uint256) {
        if (t <= DRAND_GENESIS) return 1;
        return (t - DRAND_GENESIS + DRAND_PERIOD - 1) / DRAND_PERIOD + 1;
    }

    function roundTime(uint64 round) public pure returns (uint256) {
        return DRAND_GENESIS + (uint256(round) - 1) * DRAND_PERIOD;
    }

    /// @notice The random open that must be delivered next in a drop, and how many are waiting.
    function nextUp(uint256 dropId) external view returns (uint256 number, uint64 round, uint256 waiting) {
        uint256 h = queueHead[dropId];
        waiting = _queue[dropId].length - h;
        if (waiting == 0) return (0, 0, 0);
        number = _queue[dropId][h];
        round = pending[_drops[dropId].binder][number].round;
    }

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

    /// @notice 0 = not a pack, 1 = sealed (unopened), 2 = opening (locked here), 3 = opened.
    function packState(address binder, uint256 id) external view returns (uint8 state, uint256 dropId, uint64 round) {
        uint256 n = _num(binder, id);
        uint256 x = _dropOf[binder][n];
        if (x == 0) return (0, 0, 0);
        dropId = x - 1;
        if (isOpened[binder][n]) return (3, dropId, 0);
        if (pending[binder][n].opener != address(0)) return (2, dropId, pending[binder][n].round);
        return (1, dropId, 0);
    }

    // ---------------- owner (no power over prizes or packs) ----------------

    /// @notice Allow another Binder collection. It can never be un-allowed, so the owner can
    /// never freeze packs that already exist.
    function allowBinder(address binder) external onlyOwner {
        require(binder.code.length > 0, "not a contract");
        binderOk[binder] = true;
        emit BinderSet(binder, true);
    }
}
