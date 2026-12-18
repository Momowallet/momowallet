// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
contract MockDrand {
  function randomnessIfValid(uint64 round, bytes calldata sig) external pure returns (bool, bytes32) {
    if (sig.length == 128 && keccak256(sig) == keccak256(abi.encodePacked(keccak256(abi.encode("drand", round)), keccak256(abi.encode("drand", round)), keccak256(abi.encode("drand", round)), keccak256(abi.encode("drand", round))))) return (true, sha256(sig));
    return (false, bytes32(0));
  }
}
