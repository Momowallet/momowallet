// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// MomoWallet Binder collections: anyone launches their own Binder collection from their wallet.
// Deploy BinderFactory once (from Remix). Creators call factory.launch(...).
import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.0.2/contracts/token/ERC721/ERC721.sol";
import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.0.2/contracts/token/common/ERC2981.sol";
import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.0.2/contracts/access/Ownable2Step.sol";
import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.0.2/contracts/utils/cryptography/MerkleProof.sol";
import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.0.2/contracts/utils/Strings.sol";

interface IRegistry6551 {
    function createAccount(address impl, bytes32 salt, uint256 chainId, address tokenContract, uint256 tokenId) external returns (address);
    function account(address impl, bytes32 salt, uint256 chainId, address tokenContract, uint256 tokenId) external view returns (address);
}
interface IBal { function balanceOf(address) external view returns (uint256); }

contract BinderFactory is Ownable2Step {
    address public constant REGISTRY = 0x000000006551c19487814612e58FE06813775758;
    address public immutable implementation;
    string public host;               // e.g. https://momowallet.app/m/
    address public treasury;          // platform cut goes here
    uint16 public platformBps;        // starts at 0, capped at 5%
    address[] public collections;
    mapping(address => bool) public isCollection;

    event Launched(address indexed collection, address indexed creator, string name);
    event PlatformFee(uint16 bps, address treasury);

    constructor(address implementation_, string memory host_) Ownable(msg.sender) {
        implementation = implementation_;
        host = host_;
        treasury = msg.sender;
    }

    struct Rule { address token; uint96 min; }   // "at least min NFTs of token inside each Binder"

    struct Params {
        string name; string symbol; string description;
        uint256 price;        // mint price in wei (0 = free)
        uint96 royaltyBps;    // creator royalty, max 10%
        uint32 maxSupply;     // 0 = unlimited
        uint8 mintMode;       // 0 anyone, 1 holders of gate, 2 allowlist
        address gate;         // for mode 1
        bytes32 merkleRoot;   // for mode 2
        bool enforceRules;    // true = Binders that break rules can't be sold/sent; false = shown only
        uint32 maxPerWallet;  // 0 = no limit
    }

    function launch(Params calldata p, Rule[] calldata rules) external returns (address c) {
        c = address(new BinderCollection(p, rules, msg.sender));
        collections.push(c);
        isCollection[c] = true;
        emit Launched(c, msg.sender, p.name);
    }

    function count() external view returns (uint256) { return collections.length; }

    function setPlatform(uint16 bps, address t) external onlyOwner {
        require(bps <= 500 && t != address(0), "max 5%");
        platformBps = bps; treasury = t;
        emit PlatformFee(bps, t);
    }
    function setHost(string calldata h) external onlyOwner { host = h; }
}

contract BinderCollection is ERC721, ERC2981, Ownable2Step {
    using Strings for uint256;
    using Strings for address;

    BinderFactory public immutable factory;
    string public description;
    uint256 public price;
    uint32 public immutable maxSupply;
    uint32 public maxPerWallet;
    uint8 public mintMode;
    address public gate;
    bytes32 public merkleRoot;
    bool public immutable enforceRules;
    bool public mintOpen = true;
    uint256 public totalSupply;
    BinderFactory.Rule[] private _rules;
    mapping(address => uint32) public minted;

    event MetadataUpdate(uint256 _tokenId);

    constructor(BinderFactory.Params memory p, BinderFactory.Rule[] memory rules, address creator)
        ERC721(p.name, p.symbol) Ownable(creator)
    {
        require(p.royaltyBps <= 1000, "royalty max 10%");
        require(rules.length <= 5, "max 5 rules");
        require(p.mintMode <= 2, "mode");
        factory = BinderFactory(msg.sender);
        description = p.description;
        price = p.price;
        maxSupply = p.maxSupply;
        maxPerWallet = p.maxPerWallet;
        mintMode = p.mintMode;
        gate = p.gate;
        merkleRoot = p.merkleRoot;
        enforceRules = p.enforceRules;
        for (uint i; i < rules.length; i++) { require(rules[i].token != address(0) && rules[i].min > 0, "rule"); _rules.push(rules[i]); }
        _setDefaultRoyalty(creator, p.royaltyBps);
    }

    // ---- minting ----
    function mint(uint256 qty, bytes32[] calldata proof) external payable {
        require(mintOpen, "mint closed");
        require(qty > 0 && qty <= 10, "1-10");
        if (maxSupply > 0) require(totalSupply + qty <= maxSupply, "sold out");
        if (maxPerWallet > 0) require(minted[msg.sender] + qty <= maxPerWallet, "wallet limit");
        if (mintMode == 1) require(IBal(gate).balanceOf(msg.sender) > 0, "holders only");
        if (mintMode == 2) require(MerkleProof.verify(proof, merkleRoot, keccak256(abi.encodePacked(msg.sender))), "not on list");
        uint256 cost = price * qty;
        require(msg.value == cost, "wrong price");
        minted[msg.sender] += uint32(qty);
        for (uint i; i < qty; i++) {
            uint256 id = ++totalSupply;
            _safeMint(msg.sender, id);
            IRegistry6551(factory.REGISTRY()).createAccount(factory.implementation(), 0, block.chainid, address(this), id);
        }
        if (cost > 0) {
            uint256 cut = cost * factory.platformBps() / 10000;
            if (cut > 0) _send(factory.treasury(), cut);
            _send(owner(), cost - cut);
        }
    }

    function _send(address to, uint256 v) private { (bool ok,) = to.call{value: v}(""); require(ok, "pay"); }

    // ---- the Binder's wallet and rules ----
    function account(uint256 id) public view returns (address) {
        return IRegistry6551(factory.REGISTRY()).account(factory.implementation(), 0, block.chainid, address(this), id);
    }
    function rules() external view returns (BinderFactory.Rule[] memory) { return _rules; }

    // true when the Binder holds what the collection requires
    function meetsRules(uint256 id) public view returns (bool) {
        address a = account(id);
        for (uint i; i < _rules.length; i++) {
            if (IBal(_rules[i].token).balanceOf(a) < _rules[i].min) return false;
        }
        return true;
    }

    function _update(address to, uint256 id, address auth) internal override returns (address from) {
        from = super._update(to, id, auth);
        if (from != address(0) && to != address(0)) {
            require(to != account(id), "can't put a Binder inside itself");
            if (enforceRules) require(meetsRules(id), "Binder doesn't meet collection rules");
        }
    }

    // ---- metadata (served by momowallet.app, reads the chain) ----
    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        return string.concat(factory.host(), address(this).toHexString(), "/", id.toString());
    }
    function contractURI() external view returns (string memory) {
        return string.concat(factory.host(), address(this).toHexString(), "/collection");
    }
    function refresh(uint256 id) external { emit MetadataUpdate(id); }

    // ---- creator controls ----
    function setPrice(uint256 p) external onlyOwner { price = p; }
    function setMint(bool open) external onlyOwner { mintOpen = open; }
    function setMaxPerWallet(uint32 m) external onlyOwner { maxPerWallet = m; }
    function setAccess(uint8 mode, address g, bytes32 root) external onlyOwner { require(mode <= 2, "mode"); mintMode = mode; gate = g; merkleRoot = root; }
    function setDescription(string calldata d) external onlyOwner { description = d; }
    function setRoyalty(address to, uint96 bps) external onlyOwner { require(bps <= 1000, "max 10%"); _setDefaultRoyalty(to, bps); }

    function supportsInterface(bytes4 i) public view override(ERC721, ERC2981) returns (bool) {
        return i == bytes4(0x49064906) || super.supportsInterface(i);
    }
}
