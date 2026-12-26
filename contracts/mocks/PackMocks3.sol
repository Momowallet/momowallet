// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {ERC20} from "@openzeppelin/contracts@5.0.2/token/ERC20/ERC20.sol";
contract FeeToken is ERC20 { constructor() ERC20("Fee","FEE") { _mint(msg.sender, 1e24);} function _update(address f,address t,uint256 v) internal override { if(f!=address(0)&&t!=address(0)){uint256 fee=v/100; super._update(f,address(0xdead),fee); v-=fee;} super._update(f,t,v);} }
contract BlockToken is ERC20 { address public blocked; constructor() ERC20("Block","BLK") { _mint(msg.sender, 1e24);} function setBlocked(address b) external {blocked=b;} function _update(address f,address t,uint256 v) internal override { require(t!=blocked,"blocked"); super._update(f,t,v);} }
contract NoRetToken { mapping(address=>uint256) public balanceOf; mapping(address=>mapping(address=>uint256)) public allowance; constructor(){balanceOf[msg.sender]=1e24;}
  function approve(address s,uint256 v) external {allowance[msg.sender][s]=v;}
  function transfer(address t,uint256 v) external {balanceOf[msg.sender]-=v;balanceOf[t]+=v;}
  function transferFrom(address f,address t,uint256 v) external {allowance[f][msg.sender]-=v;balanceOf[f]-=v;balanceOf[t]+=v;} }
