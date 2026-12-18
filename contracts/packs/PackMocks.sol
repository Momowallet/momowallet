// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {ERC1155} from "@openzeppelin/contracts@5.0.2/token/ERC1155/ERC1155.sol";
contract MockArbSys { function arbBlockNumber() external view returns (uint256){return block.number;} function arbBlockHash(uint256 n) external view returns (bytes32){require(n<block.number && n+256>=block.number,"range");return blockhash(n);} }
contract Mock1155 is ERC1155 { constructor() ERC1155("") {} function mint(address to,uint256 id,uint256 a) external {_mint(to,id,a,"");} }
