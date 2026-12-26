// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC1155} from "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import {IERC1155Receiver} from "@openzeppelin/contracts/token/ERC1155/IERC1155Receiver.sol";
import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

/// @title MomoPot (working name)
/// @author MoneyMomos
/// @notice Holds what two players put up for one chess game (NFTs, ETH, or a coin on the owner's short
/// list, USDG to start) and hands it to the winner.
/// Nothing in here is tied to one chain: deploy the same code on each chain you add. The chain id
/// is part of what the referee signs, so a result from one chain can never be used on another.
///
/// How a game goes:
///   1. The host opens a table and puts up NFTs.                      openTable
///   2. Anyone can answer with their own NFTs. Sides need not match.  makeOffer
///   3. The host picks one offer. Both stakes are now locked.         acceptOffer
///   4. The game server (the referee) signs the result and anybody
///      hands that signature in. Or the loser concedes.               settle / concede
///      The signature names the table and both players' wallets.
///   5. Each player takes what is theirs.                             claim / withdraw
///
/// What nobody can do:
///   - The owner and the referee can never send a stake to a third wallet. A result can only
///     give the pot to the host, to the guest, or give each player their own stake back.
///   - No fee is taken anywhere.
///   - An NFT that could not leave again is refused at the door: every NFT is sent out and back
///     once while it is put up, so a collection with a one-way transfer rule fails right there.
///   - If the referee goes silent, either player gets their own stake back after RESCUE_AFTER.
contract MomoPot is ReentrancyGuard, EIP712, Ownable2Step, IERC1155Receiver {
    using SafeERC20 for IERC20;

    /// amount 0: an ERC-721.
    /// token 0 and amount above 0: ETH, in wei. Send exactly that much with the call.
    /// token on the coin list and amount above 0: that coin, in its smallest unit. id must be 0.
    /// token = this contract, amount 0, id = a lot you sent in yourself (see onERC721Received).
    /// anything else with amount above 0: that many of an ERC-1155 id.
    struct Item {
        address token;
        uint256 id;
        uint256 amount;
    }

    enum Kind { Nft, Multi, Coin, Eth }

    /// One staked thing. `owner` is who may take it once it is unlocked.
    struct Lot {
        address token;
        uint256 id;
        uint256 amount;
        address owner;
        bool locked;
        Kind kind;
    }

    enum State { None, Open, Live, Done, Cancelled }
    enum Result { None, HostWins, GuestWins, Void }

    struct Table {
        address host;
        address guest;
        uint64 opened;
        uint64 started;
        State state;
        Result result;
        bool hostVoid;
        bool guestVoid;
        uint256[] hostLots;
        uint256[] guestLots;
    }

    struct Offer {
        uint256 table;
        address from;
        uint64 expires;
        bool live;
        uint256[] lots;
    }

    uint256 public constant MAX_ITEMS = 20;
    /// A live game nobody settled can be undone by anyone after this long. Games last minutes,
    /// so this only ever matters when the game server is down.
    uint256 public constant RESCUE_AFTER = 3 days;
    /// Gas given to each automatic send, so one broken token cannot block the others.
    uint256 public constant SEND_GAS = 300_000;
    bytes4 public constant DROP_TAG = "MOMO";

    bytes32 private constant RESULT_TYPEHASH = keccak256("Result(uint256 table,address host,address guest,uint8 result)");

    address public referee;
    bool public paused;
    uint256 public tableCount;
    uint256 public offerCount;
    uint256 public lotCount;

    mapping(uint256 => Table) private _tables;
    mapping(uint256 => Offer) private _offers;
    mapping(uint256 => Lot) public lots;
    /// Coins players may put up. Only plain coins belong here: none that take a cut of each transfer.
    mapping(address => bool) public coinAllowed;
    bool private _pulling;

    event TableOpened(uint256 indexed table, address indexed host);
    event TableCancelled(uint256 indexed table);
    event OfferMade(uint256 indexed offer, uint256 indexed table, address indexed from);
    event OfferWithdrawn(uint256 indexed offer);
    event TableStarted(uint256 indexed table, uint256 indexed offer, address indexed guest);
    event TableSettled(uint256 indexed table, Result result, address by);
    event LotSent(uint256 indexed lot, address indexed to);
    event LotHeld(uint256 indexed lot, address indexed owner);
    event RefereeChanged(address referee);
    /// An NFT its owner sent in directly. It is theirs, unlocked, until they put it on a table.
    event LotReceived(uint256 indexed lot, address indexed owner, address indexed token, uint256 id);
    event PausedChanged(bool paused);
    event CoinChanged(address indexed coin, bool allowed);

    error IsPaused();
    error NotYours();
    error WrongState();
    error Expired();
    error BadStake();
    error BadResult();
    error BadSignature();
    error TooEarly();
    error NotReceived();
    error Unsolicited();
    error MoreGas();
    error CannotComeBack();
    error ProbeOk();

    constructor(address referee_, address[] memory coins) EIP712("MomoPot", "1") Ownable(msg.sender) {
        referee = referee_;
        emit RefereeChanged(referee_);
        for (uint256 i; i < coins.length; ++i) _setCoin(coins[i], true);
    }

    modifier open() {
        if (paused) revert IsPaused();
        _;
    }

    // ------------------------------------------------------------------ setting up a game

    /// @notice Open a table and put up your NFTs. Approve this contract for each collection first
    /// (setApprovalForAll). You can cancel and get everything back until you accept an offer.
    function openTable(Item[] calldata items) external payable nonReentrant open returns (uint256 id) {
        id = ++tableCount;
        Table storage t = _tables[id];
        t.host = msg.sender;
        t.opened = uint64(block.timestamp);
        t.state = State.Open;
        _takeAll(items, t.hostLots);
        emit TableOpened(id, msg.sender);
    }

    function cancelTable(uint256 id) external nonReentrant {
        Table storage t = _tables[id];
        if (msg.sender != t.host) revert NotYours();
        if (t.state != State.Open) revert WrongState();
        t.state = State.Cancelled;
        _unlock(t.hostLots, t.host);
        _sendAll(t.hostLots);
        emit TableCancelled(id);
    }

    /// @notice Answer an open table with your own NFTs. Take them back any time before the host accepts.
    /// @param expires The host cannot accept after this time, so an old offer can't start a game you left.
    function makeOffer(uint256 table, Item[] calldata items, uint64 expires)
        external
        payable
        nonReentrant
        open
        returns (uint256 id)
    {
        Table storage t = _tables[table];
        if (t.state != State.Open) revert WrongState();
        if (msg.sender == t.host) revert NotYours();
        if (expires <= block.timestamp) revert Expired();
        id = ++offerCount;
        Offer storage o = _offers[id];
        o.table = table;
        o.from = msg.sender;
        o.expires = expires;
        o.live = true;
        _takeAll(items, o.lots);
        emit OfferMade(id, table, msg.sender);
    }

    function withdrawOffer(uint256 id) external nonReentrant {
        Offer storage o = _offers[id];
        if (msg.sender != o.from) revert NotYours();
        if (!o.live) revert WrongState();
        o.live = false;
        _unlock(o.lots, o.from);
        _sendAll(o.lots);
        emit OfferWithdrawn(id);
    }

    /// @notice The host agrees to one offer. From here both stakes are locked until there is a result.
    function acceptOffer(uint256 id) external nonReentrant open {
        Offer storage o = _offers[id];
        Table storage t = _tables[o.table];
        if (msg.sender != t.host) revert NotYours();
        if (t.state != State.Open || !o.live) revert WrongState();
        if (block.timestamp > o.expires) revert Expired();
        o.live = false;
        t.guest = o.from;
        t.guestLots = o.lots;
        t.started = uint64(block.timestamp);
        t.state = State.Live;
        emit TableStarted(o.table, id, o.from);
    }

    // ------------------------------------------------------------------ ending a game

    /// @notice Hand in the result the referee signed. Anyone can send it; the winner usually does.
    function settle(uint256 table, Result result, bytes calldata signature) external nonReentrant {
        _checkSigned(table, result, signature);
        _finish(table, result);
    }

    /// @notice settle, then send the caller everything that is now theirs from this table.
    function settleAndClaim(uint256 table, Result result, bytes calldata signature) external nonReentrant {
        _checkSigned(table, result, signature);
        _finish(table, result);
        _claim(table, msg.sender);
    }

    /// @notice A player gives up. The other player wins. No referee needed.
    function concede(uint256 table) external nonReentrant {
        Table storage t = _tables[table];
        if (msg.sender == t.host) _finish(table, Result.GuestWins);
        else if (msg.sender == t.guest) _finish(table, Result.HostWins);
        else revert NotYours();
    }

    /// @notice Both players agree to call it off. When both have said so, each gets their own stake back.
    function agreeVoid(uint256 table) external nonReentrant {
        Table storage t = _tables[table];
        if (t.state != State.Live) revert WrongState();
        if (msg.sender == t.host) t.hostVoid = true;
        else if (msg.sender == t.guest) t.guestVoid = true;
        else revert NotYours();
        if (t.hostVoid && t.guestVoid) _finish(table, Result.Void);
    }

    /// @notice Safety net. If a live game has no result RESCUE_AFTER after it started, anyone can undo it
    /// and each player gets their own stake back.
    function rescue(uint256 table) external nonReentrant {
        Table storage t = _tables[table];
        if (t.state != State.Live) revert WrongState();
        if (block.timestamp < uint256(t.started) + RESCUE_AFTER) revert TooEarly();
        _finish(table, Result.Void);
    }

    // ------------------------------------------------------------------ taking NFTs out

    /// @notice Send the caller every unlocked stake they own from this table. A token that refuses to move
    /// is skipped and stays theirs; take it with `withdraw` later.
    function claim(uint256 table) external nonReentrant {
        _claim(table, msg.sender);
    }

    /// @notice Take specific unlocked stakes you own, to any wallet. Fails if one of them will not move.
    function withdraw(uint256[] calldata lotIds, address to) external nonReentrant {
        for (uint256 i; i < lotIds.length; ++i) {
            Lot memory l = lots[lotIds[i]];
            if (l.owner != msg.sender) revert NotYours();
            if (l.locked) revert WrongState();
            delete lots[lotIds[i]];
            if (to == address(0)) revert BadStake();
            if (l.kind == Kind.Nft) IERC721(l.token).transferFrom(address(this), to, l.id);
            else if (l.kind == Kind.Coin) IERC20(l.token).safeTransfer(to, l.amount);
            else if (l.kind == Kind.Eth) {
                (bool ok,) = to.call{value: l.amount}("");
                if (!ok) revert NotReceived();
            } else IERC1155(l.token).safeTransferFrom(address(this), to, l.id, l.amount, "");
            emit LotSent(lotIds[i], to);
        }
    }

    // ------------------------------------------------------------------ owner

    /// @notice Change the wallet whose signature counts as the result. It still can only pick host, guest or void.
    function setReferee(address referee_) external onlyOwner {
        referee = referee_;
        emit RefereeChanged(referee_);
    }

    /// @notice Stops new tables, offers and accepts. Ending games and taking NFTs out always work.
    function setPaused(bool paused_) external onlyOwner {
        paused = paused_;
        emit PausedChanged(paused_);
    }

    /// @notice Add or remove a coin players may put up. Removing one only stops new stakes; what is
    /// already in a game still ends and pays out as usual.
    function setCoin(address coin, bool allowed) external onlyOwner {
        _setCoin(coin, allowed);
    }

    // ------------------------------------------------------------------ reading

    function tableOf(uint256 id) external view returns (Table memory) {
        return _tables[id];
    }

    function offerOf(uint256 id) external view returns (Offer memory) {
        return _offers[id];
    }

    /// @notice What the referee signs (EIP-712). Both players are part of it, so a result for one pair of
    /// players can never be used on a table that belongs to anybody else.
    function resultDigest(uint256 table, address host, address guest, Result result) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(RESULT_TYPEHASH, table, host, guest, uint8(result))));
    }

    struct TableView {
        address host;
        address guest;
        uint256 opened;
        uint256 started;
        State state;
        Result result;
        uint256[] hostIds;
        uint256[] guestIds;
        Lot[] hostStake;
        Lot[] guestStake;
    }

    struct OfferView {
        uint256 table;
        address from;
        uint256 expires;
        bool live;
        uint256[] ids;
        Lot[] stake;
    }

    /// @notice One table with both stakes spelled out. A stake that has left shows as empty.
    function look(uint256 id) external view returns (TableView memory v) {
        Table storage t = _tables[id];
        v = TableView(t.host, t.guest, t.opened, t.started, t.state, t.result, t.hostLots, t.guestLots, _spell(t.hostLots), _spell(t.guestLots));
    }

    /// @notice One offer with its stake spelled out.
    function lookOffer(uint256 id) external view returns (OfferView memory v) {
        Offer storage o = _offers[id];
        v = OfferView(o.table, o.from, o.expires, o.live, o.lots, _spell(o.lots));
    }

    /// @notice Everything `who` still has in here among lots `from` to `to`, so nothing can be forgotten.
    function lotsOf(address who, uint256 from, uint256 to) external view returns (uint256[] memory ids) {
        if (to > lotCount) to = lotCount;
        ids = new uint256[](to >= from ? to - from + 1 : 0);
        uint256 n;
        for (uint256 i = from; i <= to; ++i) if (who != address(0) && lots[i].owner == who) ids[n++] = i;
        assembly ("memory-safe") { mstore(ids, n) }
    }

    /// @notice Open or live tables of `who` among tables `from` to `to`.
    function tablesOf(address who, uint256 from, uint256 to) external view returns (uint256[] memory ids) {
        if (to > tableCount) to = tableCount;
        ids = new uint256[](to >= from ? to - from + 1 : 0);
        uint256 n;
        for (uint256 i = from; i <= to; ++i) {
            Table storage t = _tables[i];
            if ((t.state == State.Open || t.state == State.Live) && (t.host == who || t.guest == who)) ids[n++] = i;
        }
        assembly ("memory-safe") { mstore(ids, n) }
    }

    /// @notice Offers of `who` that still hold a stake among offers `from` to `to`.
    function offersOf(address who, uint256 from, uint256 to) external view returns (uint256[] memory ids) {
        if (to > offerCount) to = offerCount;
        ids = new uint256[](to >= from ? to - from + 1 : 0);
        uint256 n;
        for (uint256 i = from; i <= to; ++i) if (_offers[i].live && _offers[i].from == who) ids[n++] = i;
        assembly ("memory-safe") { mstore(ids, n) }
    }

    function _spell(uint256[] storage ids) private view returns (Lot[] memory out) {
        out = new Lot[](ids.length);
        for (uint256 i; i < ids.length; ++i) out[i] = lots[ids[i]];
    }

    function supportsInterface(bytes4 id) external pure returns (bool) {
        return id == type(IERC1155Receiver).interfaceId || id == type(IERC165).interfaceId;
    }

    /// @notice The way in for collections whose transfer rules refuse an approved contract but let an owner
    /// send: call safeTransferFrom(you, this, id, DROP_TAG) on the collection. No approval is needed.
    /// The NFT is only accepted if this contract can prove, right now, that it can send it back.
    /// It waits here as yours until you put it on a table, and `withdraw` returns it any time before that.
    /// Without the tag the transfer fails, so nothing can be left here by mistake.
    function onERC721Received(address, address from, uint256 id, bytes calldata data) external open returns (bytes4) {
        if (data.length != 4 || bytes4(data) != DROP_TAG) revert Unsolicited();
        if (from == address(0) || IERC721(msg.sender).ownerOf(id) != address(this)) revert NotReceived();
        // send it back for real inside a call that always undoes itself
        try this.probe(msg.sender, from, id) {}
        catch (bytes memory why) {
            if (why.length != 4 || bytes4(why) != ProbeOk.selector) revert CannotComeBack();
        }
        uint256 lot = ++lotCount;
        lots[lot] = Lot(msg.sender, id, 0, from, false, Kind.Nft);
        emit LotReceived(lot, from, msg.sender, id);
        return this.onERC721Received.selector;
    }

    /// Only this contract can call it, and it always reverts, so it never moves anything.
    function probe(address token, address to, uint256 id) external {
        if (msg.sender != address(this)) revert NotYours();
        IERC721(token).transferFrom(address(this), to, id);
        if (IERC721(token).ownerOf(id) != to) revert CannotComeBack();
        revert ProbeOk();
    }

    /// ERC-1155 can only arrive while this contract is pulling a stake.
    function onERC1155Received(address, address, uint256, uint256, bytes calldata) external view returns (bytes4) {
        if (!_pulling) revert Unsolicited();
        return IERC1155Receiver.onERC1155Received.selector;
    }

    function onERC1155BatchReceived(address, address, uint256[] calldata, uint256[] calldata, bytes calldata)
        external
        pure
        returns (bytes4)
    {
        revert Unsolicited();
    }

    // ------------------------------------------------------------------ inside

    function _setCoin(address coin, bool allowed) private {
        if (allowed && coin.code.length == 0) revert BadStake();
        coinAllowed[coin] = allowed;
        emit CoinChanged(coin, allowed);
    }

    function _checkSigned(uint256 table, Result result, bytes calldata signature) private view {
        if (result == Result.None) revert BadResult();
        Table storage t = _tables[table];
        if (!SignatureChecker.isValidSignatureNow(referee, resultDigest(table, t.host, t.guest, result), signature)) {
            revert BadSignature();
        }
    }

    /// Bookkeeping only. No token moves here, so no token can stop a game from ending.
    function _finish(uint256 id, Result result) private {
        Table storage t = _tables[id];
        if (t.state != State.Live) revert WrongState();
        t.state = State.Done;
        t.result = result;
        _unlock(t.hostLots, result == Result.GuestWins ? t.guest : t.host);
        _unlock(t.guestLots, result == Result.HostWins ? t.host : t.guest);
        emit TableSettled(id, result, msg.sender);
    }

    function _claim(uint256 id, address who) private {
        Table storage t = _tables[id];
        _sendOwned(t.hostLots, who);
        _sendOwned(t.guestLots, who);
    }

    function _takeAll(Item[] calldata items, uint256[] storage into) private {
        if (items.length == 0 || items.length > MAX_ITEMS) revert BadStake();
        uint256 eth;
        for (uint256 i; i < items.length; ++i) {
            if (items[i].token == address(0)) eth += items[i].amount;
            into.push(_take(items[i], msg.sender));
        }
        if (eth != msg.value) revert BadStake();
    }

    /// In, out, in. The trip out proves this contract is allowed to send the NFT back.
    function _take(Item calldata it, address from) private returns (uint256 lotId) {
        if (it.token == address(this)) {
            // already here, sent in by its owner
            Lot storage mine = lots[it.id];
            if (mine.owner != from) revert NotYours();
            if (mine.locked || it.amount != 0) revert BadStake();
            mine.locked = true;
            return it.id;
        }
        Kind kind;
        if (it.token == address(0)) {
            // the caller already sent it; _takeAll checks the total
            if (it.amount == 0 || it.id != 0) revert BadStake();
            kind = Kind.Eth;
        } else if (it.amount != 0 && coinAllowed[it.token]) {
            if (it.id != 0) revert BadStake();
            kind = Kind.Coin;
            uint256 before = IERC20(it.token).balanceOf(address(this));
            IERC20(it.token).safeTransferFrom(from, address(this), it.amount);
            if (IERC20(it.token).balanceOf(address(this)) != before + it.amount) revert NotReceived();
        } else if (it.amount == 0) {
            IERC721 token = IERC721(it.token);
            token.transferFrom(from, address(this), it.id);
            token.transferFrom(address(this), from, it.id);
            token.transferFrom(from, address(this), it.id);
            if (token.ownerOf(it.id) != address(this)) revert NotReceived();
        } else {
            kind = Kind.Multi;
            IERC1155 token = IERC1155(it.token);
            uint256 had = token.balanceOf(address(this), it.id);
            _pulling = true;
            token.safeTransferFrom(from, address(this), it.id, it.amount, "");
            token.safeTransferFrom(address(this), from, it.id, it.amount, "");
            token.safeTransferFrom(from, address(this), it.id, it.amount, "");
            _pulling = false;
            if (token.balanceOf(address(this), it.id) != had + it.amount) revert NotReceived();
        }
        lotId = ++lotCount;
        lots[lotId] = Lot(it.token, it.id, it.amount, from, true, kind);
    }

    function _unlock(uint256[] storage ids, address owner_) private {
        for (uint256 i; i < ids.length; ++i) {
            Lot storage l = lots[ids[i]];
            l.owner = owner_;
            l.locked = false;
        }
    }

    function _sendAll(uint256[] storage ids) private {
        for (uint256 i; i < ids.length; ++i) {
            _trySend(ids[i]);
        }
    }

    function _sendOwned(uint256[] storage ids, address who) private {
        for (uint256 i; i < ids.length; ++i) {
            Lot storage l = lots[ids[i]];
            if (l.owner == who && !l.locked) _trySend(ids[i]);
        }
    }

    function _trySend(uint256 lotId) private {
        Lot memory l = lots[lotId];
        if (l.owner == address(0)) return;
        // Without this a wallet could guess too little gas, the send would fail quietly and the stake would just wait.
        if (gasleft() < SEND_GAS + SEND_GAS / 32 + 40_000) revert MoreGas();
        bool sent;
        if (l.kind == Kind.Eth) {
            address to = l.owner;
            uint256 value = l.amount;
            uint256 g = SEND_GAS;
            // no return data is copied, so the receiver cannot waste our gas with a huge answer
            assembly ("memory-safe") {
                sent := call(g, to, value, 0, 0, 0, 0)
            }
        } else if (l.kind == Kind.Coin) {
            (bool ok, bytes memory ret) =
                l.token.call{gas: SEND_GAS}(abi.encodeCall(IERC20.transfer, (l.owner, l.amount)));
            sent = ok && (ret.length == 0 ? l.token.code.length > 0 : ret.length >= 32 && abi.decode(ret, (uint256)) == 1);
        } else if (l.kind == Kind.Nft) {
            try IERC721(l.token).transferFrom{gas: SEND_GAS}(address(this), l.owner, l.id) {
                sent = true;
            } catch {}
        } else {
            try IERC1155(l.token).safeTransferFrom{gas: SEND_GAS}(address(this), l.owner, l.id, l.amount, "") {
                sent = true;
            } catch {}
        }
        if (sent) {
            delete lots[lotId];
            emit LotSent(lotId, l.owner);
        } else {
            emit LotHeld(lotId, l.owner);
        }
    }
}
