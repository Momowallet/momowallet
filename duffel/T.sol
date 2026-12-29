// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
contract Col is ERC721 { address public owner; uint256 public maxSupply; uint256 public totalSupply; uint8 public mode;
 constructor(string memory n,uint256 m,uint8 md) ERC721(n,n){owner=msg.sender;maxSupply=m;mode=md;}
 function mintTo(address t,uint256 a,uint256 b) external {for(uint256 i=a;i<=b;i++){_mint(t,i);totalSupply++;}}
 function own(address o) external {owner=o;}
 // mode 1: only the holder itself may send (blocks loaders). mode 2: holders that are contracts can't send (stuck)
 function _update(address to,uint256 id,address auth) internal override returns(address){address f=_ownerOf(id);if(f!=address(0)){if(mode==1)require(msg.sender==f,"validator");if(mode==2)require(f.code.length==0,"stuck");}return super._update(to,id,auth);} }
contract Tok is ERC20 { constructor() ERC20("USD Global","USDG"){_mint(msg.sender,1e12);} function decimals() public pure override returns(uint8){return 6;}
 mapping(address=>bool) public no; function block_(address a) external {no[a]=true;} function _update(address f,address t,uint256 v) internal override {require(!no[t],"blocked address");super._update(f,t,v);} }
contract Edn is ERC1155 { string public name="Knuckles"; constructor() ERC1155(""){_mint(msg.sender,1,500,"");} }
contract MC3 { struct C{address target;bool allowFailure;bytes callData;} struct R{bool success;bytes returnData;}
 function aggregate3(C[] calldata c) external payable returns(R[] memory r){r=new R[](c.length);for(uint i;i<c.length;i++){(r[i].success,r[i].returnData)=c[i].target.call(c[i].callData);require(r[i].success||c[i].allowFailure);}} }
