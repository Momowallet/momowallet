// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/ERC721.sol";
import {IERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/IERC721.sol";
import {IERC721Receiver} from "@openzeppelin/contracts@5.0.2/token/ERC721/IERC721Receiver.sol";
import {IERC1155Receiver} from "@openzeppelin/contracts@5.0.2/token/ERC1155/IERC1155Receiver.sol";
import {IERC165} from "@openzeppelin/contracts@5.0.2/utils/introspection/IERC165.sol";
import {IERC1271} from "@openzeppelin/contracts@5.0.2/interfaces/IERC1271.sol";
import {ERC2981} from "@openzeppelin/contracts@5.0.2/token/common/ERC2981.sol";
import {Ownable} from "@openzeppelin/contracts@5.0.2/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts@5.0.2/access/Ownable2Step.sol";
import {Strings} from "@openzeppelin/contracts@5.0.2/utils/Strings.sol";
import {ECDSA} from "@openzeppelin/contracts@5.0.2/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts@5.0.2/utils/cryptography/MessageHashUtils.sol";

interface IERC6551Registry {
    function createAccount(address implementation, bytes32 salt, uint256 chainId, address tokenContract, uint256 tokenId) external returns (address);
    function account(address implementation, bytes32 salt, uint256 chainId, address tokenContract, uint256 tokenId) external view returns (address);
}

interface IBalance {
    function balanceOf(address a) external view returns (uint256);
}

interface IBinderBound {
    function isBound(uint256 id) external view returns (bool);
}

/// @title Binder wallet (vault) for Binder v3
/// @notice ERC-6551 wallet owned by one Binder. It can only receive things and, when its Binder is
///         unbound, send them out. It cannot approve, sign, or call anything else, so nothing can be
///         pulled out by a third party at any time.
contract BinderAccount is IERC165, IERC1271, IERC721Receiver, IERC1155Receiver {
    uint256 public state;

    receive() external payable {}

    /// @notice ERC-6551: (chainId, tokenContract, tokenId) from the proxy's bytecode footer.
    function token() public view returns (uint256 chainId, address tokenContract, uint256 tokenId) {
        bytes memory footer = new bytes(0x60);
        assembly {
            extcodecopy(address(), add(footer, 0x20), 0x4d, 0x60)
        }
        return abi.decode(footer, (uint256, address, uint256));
    }

    function owner() public view returns (address) {
        (uint256 chainId, address tc, uint256 id) = token();
        if (chainId != block.chainid) return address(0);
        return IERC721(tc).ownerOf(id);
    }

    function bound() public view returns (bool) {
        (, address tc, uint256 id) = token();
        return IBinderBound(tc).isBound(id);
    }

    /// @notice ERC-6551 execute. Only plain calls that move this wallet's own things out are allowed.
    function execute(address to, uint256 value, bytes calldata data, uint8 operation) external payable returns (bytes memory) {
        require(operation == 0, "only call");
        require(msg.sender == owner(), "not the holder");
        require(!bound(), "Binder is bound");
        _checkMove(data);
        ++state;
        (bool ok, bytes memory r) = to.call{value: value}(data);
        if (!ok) {
            assembly {
                revert(add(r, 32), mload(r))
            }
        }
        return r;
    }

    struct Operation {
        address to;
        uint256 value;
        bytes data;
        uint8 operation;
    }

    /// @notice Several moves out in one approval. Same rules as execute for every step.
    function executeBatch(Operation[] calldata ops) external payable returns (bytes[] memory results) {
        require(msg.sender == owner(), "not the holder");
        require(!bound(), "Binder is bound");
        results = new bytes[](ops.length);
        for (uint256 i; i < ops.length; ++i) {
            require(ops[i].operation == 0, "only call");
            _checkMove(ops[i].data);
            ++state;
            (bool ok, bytes memory r) = ops[i].to.call{value: ops[i].value}(ops[i].data);
            if (!ok) {
                assembly {
                    revert(add(r, 32), mload(r))
                }
            }
            results[i] = r;
        }
    }

    function _checkMove(bytes calldata data) private view {
        if (data.length == 0) return; // send ETH
        require(data.length >= 4, "bad call");
        bytes4 s = bytes4(data[:4]);
        if (s == 0xa9059cbb) return; // ERC-20 transfer(to, amount)
        if (
            s == 0x23b872dd || // transferFrom(from, to, id)
            s == 0x42842e0e || // safeTransferFrom(from, to, id)
            s == 0xb88d4fde || // safeTransferFrom(from, to, id, data)
            s == 0xf242432a || // ERC-1155 safeTransferFrom
            s == 0x2eb2c2d6    // ERC-1155 safeBatchTransferFrom
        ) {
            require(data.length >= 36, "bad call");
            address from = address(uint160(uint256(bytes32(data[4:36]))));
            require(from == address(this), "can only move its own things");
            return;
        }
        revert("only sending things out is allowed");
    }

    /// @notice ERC-6551: the holder is a valid signer only while unbound. This wallet never signs messages.
    function isValidSigner(address signer, bytes calldata) external view returns (bytes4) {
        if (signer == owner() && !bound()) return 0x523e3260;
        return 0x00000000;
    }

    function isValidSignature(bytes32, bytes memory) external pure returns (bytes4) {
        return 0xffffffff;
    }

    function onERC721Received(address, address, uint256 tokenId, bytes calldata) external view returns (bytes4) {
        (, address tc, uint256 id) = token();
        require(!(msg.sender == tc && tokenId % 1_000_000 == id), "Binder cannot go inside itself");
        return IERC721Receiver.onERC721Received.selector;
    }

    function onERC1155Received(address, address, uint256, uint256, bytes calldata) external pure returns (bytes4) {
        return IERC1155Receiver.onERC1155Received.selector;
    }

    function onERC1155BatchReceived(address, address, uint256[] calldata, uint256[] calldata, bytes calldata) external pure returns (bytes4) {
        return IERC1155Receiver.onERC1155BatchReceived.selector;
    }

    function supportsInterface(bytes4 i) external pure returns (bool) {
        return
            i == type(IERC165).interfaceId ||
            i == 0x6faff5f1 || // IERC6551Account
            i == 0x51945447 || // IERC6551Executable
            i == type(IERC721Receiver).interfaceId ||
            i == type(IERC1155Receiver).interfaceId ||
            i == type(IERC1271).interfaceId;
    }
}

/// @title Binder v3.1 (Momo)
/// @notice Every Binder is an NFT with its own vault wallet.
///         Bind: contents are sealed. The date picked is the earliest it can be unbound; after that it stays
///         bound until the holder unbinds. A Bind carries over to every new owner.
///         Marketplace sales (any transfer not made by the holder) only work while the Binder is bound,
///         so a buyer always gets exactly what was listed. The holder can always send it directly.
///         New Binders can only be minted with a one-time pass signed by Momo.
contract BinderV5 is ERC721, ERC2981, Ownable2Step {
    IERC6551Registry public constant REGISTRY = IERC6551Registry(0x000000006551c19487814612e58FE06813775758);
    address public immutable implementation;

    uint256 public constant MAX_FEE = 0.01 ether;
    uint256 public constant maxPerTx = 10;
    uint256 public constant MAX_LOCK = 364 days;
    /// @notice Every Bind gives the Binder a new token number: number = Binder number + SEAL x (times bound).
    /// Any listing or offer made on the old number can never fill, so nobody can list, empty and then sell.
    uint256 public constant SEAL = 1_000_000;
    mapping(uint256 => uint256) public sealCount;

    uint256 public totalSupply;
    uint256 public mintFee;
    address public feeTo;
    bool public mintOpen = true;

    string private _base;
    string private _contract;

    mapping(uint256 => address[]) private _showC;
    mapping(uint256 => uint256[]) private _showT;

    mapping(uint256 => bool) private _bound;
    mapping(uint256 => uint64) private _until;
    mapping(uint256 => bool) private _vault;
    mapping(uint256 => bool) private _flex;
    mapping(uint256 => uint64) private _boundAt;
    mapping(address => uint256) public idOfWallet;

    address public signer;
    mapping(address => uint256) public nonces;
    uint256 public constant MAX_PASS_TIME = 1 hours;

    event MetadataUpdate(uint256 _tokenId);
    event BatchMetadataUpdate(uint256 _fromTokenId, uint256 _toTokenId);
    event Showcase(uint256 indexed id, address[] contracts, uint256[] tokenIds);
    event Bound(uint256 indexed id, uint64 until);
    event Extended(uint256 indexed id, uint64 until);
    event Unbound(uint256 indexed id);
    event Vaulted(uint256 indexed id, uint64 until);
    event BoundFlexible(uint256 indexed id, uint64 until);
    event LockReleased(uint256 indexed id);
    event Sealed(uint256 indexed id, uint256 oldToken, uint256 newToken);
    event BurnedEmpty(uint256 indexed id);
    event SignerSet(address signer);

    constructor(string memory host, address signer_) ERC721("Binders by Momo", "BINDER") Ownable(msg.sender) {
        require(signer_ != address(0), "bad signer");
        signer = signer_;
        implementation = address(new BinderAccount());
        string memory root = string.concat(host, Strings.toHexString(address(this)), "/");
        _base = root;
        _contract = string.concat(root, "collection");
        feeTo = msg.sender;
    }

    // ---------- mint ----------
    /// @notice The message Momo signs for a pass. Bound to this contract, chain, minter, amount, deadline and nonce.
    function passHash(address minter, uint256 qty, uint256 deadline) public view returns (bytes32) {
        return keccak256(abi.encodePacked("Momo Binder pass", block.chainid, address(this), minter, qty, deadline, nonces[minter]));
    }

    function mint(uint256 qty, uint256 deadline, bytes calldata sig) external payable returns (uint256 firstId) {
        require(mintOpen, "mint closed");
        require(qty > 0 && qty <= maxPerTx, "bad qty");
        require(msg.value == mintFee * qty, "wrong fee");
        require(block.timestamp <= deadline, "pass expired");
        require(deadline <= block.timestamp + MAX_PASS_TIME, "pass too long");
        bytes32 h = MessageHashUtils.toEthSignedMessageHash(passHash(msg.sender, qty, deadline));
        require(ECDSA.recover(h, sig) == signer, "make Binders on momowallet.app");
        ++nonces[msg.sender];
        firstId = totalSupply + 1;
        for (uint256 i; i < qty; ++i) {
            uint256 id = ++totalSupply;
            require(id < SEAL, "sold out");
            _mint(msg.sender, id);
            address w = REGISTRY.createAccount(implementation, bytes32(0), block.chainid, address(this), id);
            idOfWallet[w] = id;
        }
        if (msg.value > 0) {
            (bool ok, ) = payable(feeTo).call{value: msg.value}("");
            require(ok, "fee transfer failed");
        }
    }

    // ---------- bind ----------
    /// @notice Seal this Binder with a FIXED date. `until` is the earliest time it can be unbound
    /// (0 or past = any time). The date can never be changed, and it stays for whoever holds the Binder next.
    function bind(uint256 id, uint64 until) external {
        id = numberOf(id);
        _startBind(id, until);
        emit Bound(id, until);
        emit MetadataUpdate(tokenOf(id));
    }

    /// @notice Seal this Binder with a FLEXIBLE date. The holder can push the date later with `extend`,
    /// but the date ends the moment the Binder changes hands, so a buyer can always unbind right away.
    function bindFlex(uint256 id, uint64 until) external {
        id = numberOf(id);
        _startBind(id, until);
        _flex[id] = true;
        emit BoundFlexible(id, until);
        emit MetadataUpdate(tokenOf(id));
    }

    /// @notice Momo HODL Vault: like bind, but the Binder also cannot be sold or sent to anyone until `until`.
    function bindVault(uint256 id, uint64 until) external {
        id = numberOf(id);
        require(until > block.timestamp, "pick a future date");
        _startBind(id, until);
        _vault[id] = true;
        emit Vaulted(id, until);
        emit MetadataUpdate(tokenOf(id));
    }

    function _startBind(uint256 id, uint64 until) private {
        require(ownerOf(id) == msg.sender, "not the holder");
        require(!_bound[id], "already bound");
        require(until <= block.timestamp + MAX_LOCK, "max 364 days");
        _bound[id] = true;
        _until[id] = until;
        _boundAt[id] = uint64(block.timestamp);
        // New token number: listings and offers on the old number die here.
        uint256 oldT = tokenOf(id);
        _burn(oldT);
        sealCount[id] += 1;
        _mint(msg.sender, tokenOf(id));
        emit Sealed(id, oldT, tokenOf(id));
    }

    /// @notice True while this Binder is a HODL Vault that cannot move yet.
    function isVaulted(uint256 id) public view returns (bool) {
        id = numberOf(id);
        return _vault[id] && block.timestamp < _until[id];
    }

    /// @notice Push the earliest unbind time later. Only for flexible Binds and HODL Vaults.
    /// A fixed Bind can never be changed, so a seller can't lengthen it before a sale.
    function extend(uint256 id, uint64 until) external {
        id = numberOf(id);
        require(ownerOf(id) == msg.sender, "not the holder");
        require(_bound[id], "not bound");
        require(_flex[id] || isVaulted(id), "this Bind date is fixed");
        require(until > _until[id] && until > block.timestamp, "pick a later date");
        require(until <= block.timestamp + MAX_LOCK, "max 364 days");
        _until[id] = until;
        emit Extended(id, until);
        emit MetadataUpdate(tokenOf(id));
    }

    /// @notice Open this Binder so its holder can take things out. Only after the lock date.
    /// It keeps its token number; it gets a new one the next time it is bound.
    function unbind(uint256 id) external {
        id = numberOf(id);
        require(ownerOf(id) == msg.sender, "not the holder");
        require(_bound[id], "not bound");
        require(block.timestamp >= _until[id], "locked until the Bind date");
        _bound[id] = false;
        _vault[id] = false;
        _flex[id] = false;
        _until[id] = 0;
        emit Unbound(id);
        emit MetadataUpdate(tokenOf(id));
    }

    /// @notice The holder can burn an empty, unbound Binder so it leaves their wallet and marketplaces.
    /// It must hold no ETH. Momo's app also checks for NFTs and tokens first, because anything left
    /// inside a burned Binder's wallet is stuck forever. Nobody but the holder can burn.
    function burnEmpty(uint256 id) external {
        _burnEmpty(id);
    }

    /// @notice Same, but first checks on chain that the Binder's wallet holds none of `tokens`
    /// (ERC-20 or ERC-721 contracts). Momo's app passes every token it has ever seen go in.
    function burnEmpty(uint256 id, address[] calldata tokens) external {
        address w = REGISTRY.account(implementation, bytes32(0), block.chainid, address(this), numberOf(id));
        for (uint256 i; i < tokens.length; ++i) {
            require(IBalance(tokens[i]).balanceOf(w) == 0, "take everything out first");
        }
        _burnEmpty(id);
    }

    function _burnEmpty(uint256 id) private {
        id = numberOf(id);
        uint256 t = tokenOf(id);
        require(_ownerOf(t) == msg.sender, "not the holder");
        require(!_bound[id], "unbind it first");
        address w = REGISTRY.account(implementation, bytes32(0), block.chainid, address(this), id);
        require(w.balance == 0, "take the ETH out first");
        require(balanceOf(w) == 0, "take the Binders out first");
        delete _showC[id];
        delete _showT[id];
        _burn(t);
        emit BurnedEmpty(id);
    }

    /// @notice Can a marketplace move this Binder right now?
    function sellable(uint256 id) public view returns (bool) {
        id = numberOf(id);
        return _bound[id] && !isVaulted(id);
    }

    /// @return mode 0 not bound, 1 fixed date, 2 flexible date, 3 HODL Vault
    /// @return until_ earliest unbind time; boundAt_ when it was bound; token_ its current token number; sellable_ see sellable()
    function lockInfo(uint256 id) external view returns (uint8 mode, uint64 until_, uint64 boundAt_, uint256 token_, bool sellable_) {
        id = numberOf(id);
        mode = !_bound[id] ? 0 : _vault[id] ? 3 : _flex[id] ? 2 : 1;
        return (mode, _until[id], _boundAt[id], tokenOf(id), sellable(id));
    }

    function isBound(uint256 id) external view returns (bool) {
        id = numberOf(id);
        return _bound[id];
    }

    /// @return bound_ sealed or not; until_ earliest unbind time; canUnbind_ holder could unbind now
    function bindInfo(uint256 id) external view returns (bool bound_, uint64 until_, bool canUnbind_) {
        id = numberOf(id);
        bound_ = _bound[id];
        until_ = _until[id];
        canUnbind_ = bound_ && block.timestamp >= until_;
    }

    // ---------- views ----------
    function account(uint256 id) public view returns (address) {
        id = numberOf(id);
        return REGISTRY.account(implementation, bytes32(0), block.chainid, address(this), id);
    }

    function showcase(uint256 id) external view returns (address[] memory, uint256[] memory) {
        id = numberOf(id);
        return (_showC[id], _showT[id]);
    }

    function tokenURI(uint256 id) public view override returns (string memory) {
        id = numberOf(id);
        return string.concat(_base, Strings.toString(id), "?s=", Strings.toString(sealCount[id]));
    }

    function contractURI() external view returns (string memory) {
        return _contract;
    }

    // ---------- holder ----------
    /// @notice Pick 0, 1, 2, 3, 4, 6 or 9 NFTs that are inside this Binder to show on its picture.
    function setShowcase(uint256 id, address[] calldata c, uint256[] calldata t) external {
        id = numberOf(id);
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
        emit MetadataUpdate(tokenOf(id));
    }

    function refresh(uint256 id) external {
        id = numberOf(id);
        emit MetadataUpdate(tokenOf(id));
    }

    // ---------- safety ----------
    function _update(address to, uint256 t, address auth) internal override returns (address) {
        address from = _ownerOf(t);
        uint256 id = t % SEAL;
        if (from != address(0) && to != address(0)) {
            require(!(_vault[id] && block.timestamp < _until[id]), "HODL Vault: can't move before its date");
        }
        // Marketplace / operator transfers only while bound. The holder can always send it directly.
        if (from != address(0) && to != address(0) && auth != address(0) && auth != from) {
            require(_bound[id], "Binder must be bound to be sold");
        }
        // A flexible date ends when the Binder changes hands, so the new holder can unbind right away.
        if (from != address(0) && to != address(0) && to != from && _flex[id] && _until[id] > block.timestamp) {
            _until[id] = uint64(block.timestamp);
            emit LockReleased(id);
        }
        // No Binder inside itself: directly, through other Binders, or through any other
        // token-bound wallet (ERC-6551 Stash) of an NFT. A loop would lock everything forever.
        if (to != address(0)) {
            address cur = to;
            uint256 i;
            for (; i < 32; ++i) {
                uint256 k = idOfWallet[cur];
                if (k != 0) {
                    require(k != id, "Binder cannot go inside itself");
                    cur = _ownerOf(k + sealCount[k] * SEAL);
                    continue;
                }
                if (cur.code.length == 0) break;
                (bool isTba, address tc, uint256 tid) = _tbaToken(cur);
                if (!isTba) break;
                if (tc == address(this)) {
                    uint256 k2 = tid % SEAL;
                    require(k2 != id, "Binder cannot go inside itself");
                    cur = (k2 != 0 && k2 <= totalSupply && (tid == k2 || tid == k2 + sealCount[k2] * SEAL))
                        ? _ownerOf(k2 + sealCount[k2] * SEAL)
                        : address(0);
                } else {
                    cur = _foreignOwner(tc, tid);
                }
            }
            require(i < 32, "nested too deep");
        }
        return super._update(to, t, auth);
    }

    /// @dev If `a` is an ERC-6551 wallet on this chain, the NFT that owns it. Gas-capped, never reverts.
    function _tbaToken(address a) private view returns (bool ok, address tc, uint256 tid) {
        bytes4 sel = 0xfc0c546a; // token()
        uint256 cid;
        assembly {
            let m := mload(0x40)
            mstore(m, sel)
            ok := staticcall(30000, a, m, 4, m, 0x60)
            if iszero(eq(returndatasize(), 0x60)) { ok := 0 }
            cid := mload(m)
            tc := and(mload(add(m, 0x20)), 0xffffffffffffffffffffffffffffffffffffffff)
            tid := mload(add(m, 0x40))
        }
        if (cid != block.chainid) ok = false;
    }

    /// @dev ownerOf on another NFT contract. Gas-capped, never reverts; address(0) if unknown.
    function _foreignOwner(address tc, uint256 tid) private view returns (address o) {
        bytes4 sel = 0x6352211e; // ownerOf(uint256)
        assembly {
            let m := mload(0x40)
            mstore(m, sel)
            mstore(add(m, 4), tid)
            let ok := staticcall(50000, tc, m, 0x24, m, 0x20)
            if and(ok, eq(returndatasize(), 0x20)) { o := and(mload(m), 0xffffffffffffffffffffffffffffffffffffffff) }
        }
    }

    // ---------- numbers ----------
    /// @notice The current token number of a Binder. Accepts the Binder number or its current token number.
    function tokenOf(uint256 idOrToken) public view returns (uint256) {
        uint256 id = numberOf(idOrToken);
        return id + sealCount[id] * SEAL;
    }

    /// @notice The Binder number (1, 2, 3...) behind a token number. Old token numbers are refused.
    function numberOf(uint256 idOrToken) public view returns (uint256 id) {
        id = idOrToken % SEAL;
        require(id != 0 && id <= totalSupply, "no such Binder");
        require(idOrToken == id || idOrToken == id + sealCount[id] * SEAL, "old Binder number");
    }

    /// @notice Also answers for the plain Binder number, so each Binder's wallet always finds its holder.
    function ownerOf(uint256 t) public view override returns (address o) {
        o = _ownerOf(t);
        if (o == address(0) && t != 0 && t < SEAL && t <= totalSupply) o = _ownerOf(t + sealCount[t] * SEAL);
        if (o == address(0)) revert ERC721NonexistentToken(t);
    }

    // ---------- owner ----------
    function setFee(uint256 fee, address to) external onlyOwner {
        require(fee <= MAX_FEE, "fee too high");
        require(to != address(0), "bad fee address");
        mintFee = fee;
        feeTo = to;
    }

    function setSigner(address s_) external onlyOwner {
        require(s_ != address(0), "bad signer");
        signer = s_;
        emit SignerSet(s_);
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
