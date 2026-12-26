// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
contract MockNFT is ERC721 { constructor() ERC721("MoneyMomos","MM") {} function mint(address to, uint256 id) external { _mint(to,id);} }
contract MockToken is ERC20 { constructor() ERC20("Dough","D") { _mint(msg.sender, 1e24);} }
