// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
contract TestRegistry {
    function _code(address impl, bytes32 salt, uint256 chainId, address tc, uint256 id) internal pure returns (bytes memory) {
        return abi.encodePacked(hex"3d60ad80600a3d3981f3363d3d373d3d3d363d73", impl, hex"5af43d82803e903d91602b57fd5bf3", abi.encode(salt, chainId, tc, id));
    }
    function account(address impl, bytes32 salt, uint256 chainId, address tc, uint256 id) public view returns (address) {
        bytes32 h = keccak256(abi.encodePacked(bytes1(0xff), address(this), salt, keccak256(_code(impl, salt, chainId, tc, id))));
        return address(uint160(uint256(h)));
    }
    function createAccount(address impl, bytes32 salt, uint256 chainId, address tc, uint256 id) external returns (address a) {
        a = account(impl, salt, chainId, tc, id);
        if (a.code.length != 0) return a;
        bytes memory c = _code(impl, salt, chainId, tc, id);
        assembly { a := create2(0, add(c, 0x20), mload(c), salt) }
        require(a != address(0), "create2");
    }
}
