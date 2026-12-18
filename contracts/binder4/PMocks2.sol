// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {ERC721} from "@openzeppelin/contracts@5.0.2/token/ERC721/ERC721.sol";
import {ERC20} from "@openzeppelin/contracts@5.0.2/token/ERC20/ERC20.sol";
contract MockNFT is ERC721 { constructor() ERC721("MoneyMomos","MM") {} function mint(address to, uint256 id) external { _mint(to,id);} }
contract MockToken is ERC20 { constructor() ERC20("Dough","D") { _mint(msg.sender, 1e24);} }
contract MockTBA {
  address public tc; uint256 public tid;
  constructor(address tc_, uint256 tid_) { tc = tc_; tid = tid_; }
  function token() external view returns (uint256, address, uint256) { return (block.chainid, tc, tid); }
  function onERC721Received(address, address, uint256, bytes calldata) external pure returns (bytes4) { return 0x150b7a02; }
}
