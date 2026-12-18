// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
contract MockDrand {
  function randomnessIfValid(uint64 round, bytes calldata sig) external pure returns (bool, bytes32) {
    if (sig.length == 128 && keccak256(sig) == keccak256(abi.encodePacked(keccak256(abi.encode("drand", round)), keccak256(abi.encode("drand", round)), keccak256(abi.encode("drand", round)), keccak256(abi.encode("drand", round))))) return (true, sha256(sig));
    return (false, bytes32(0));
  }
}

// An NFT that ignores `from` in transferFrom (non-standard, seen in the wild).
contract SloppyNFT {
  mapping(uint256 => address) public ownerOf;
  mapping(address => mapping(address => bool)) public isApprovedForAll;
  function mint(address to, uint256 id) external { ownerOf[id] = to; }
  function setApprovalForAll(address o, bool ok) external { isApprovedForAll[msg.sender][o] = ok; }
  function transferFrom(address, address to, uint256 id) public { address o = ownerOf[id]; require(msg.sender == o || isApprovedForAll[o][msg.sender], "no"); ownerOf[id] = to; }
  function safeTransferFrom(address f, address to, uint256 id) external { transferFrom(f, to, id); }
}
