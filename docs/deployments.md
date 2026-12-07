# Deployments

## Robinhood Chain (chain id 4663)

| Contract | Address | Notes |
| --- | --- | --- |
| BinderV2 | [`0x69ca0f1af0958eb2126ce43d42da2c6fc1db7577`](https://robinhoodchain.blockscout.com/address/0x69ca0f1af0958eb2126ce43d42da2c6fc1db7577) | Verified. Owner `0xaDbc…7D8b`. Solidity 0.8.x, OpenZeppelin 5.0.2 |
| BinderFactory | [`0x6c3360556013b6550f255a1f5fa6cc048b123b07`](https://robinhoodchain.blockscout.com/address/0x6c3360556013b6550f255a1f5fa6cc048b123b07) | Owner `0xaDbc…7D8b`. Implementation `0x41c8…44ec`, host `https://momowallet.app/m/`. Launches are clones of the template |
| BinderCollection template | `0xc212930a6987efb5969bfb0d8d1e78dc0b44137c` | Logic for every launched collection (locked) |
| ERC-6551 Registry | `0x000000006551c19487814612e58FE06813775758` | Canonical, permissionless |
| Tokenbound v3 account | `0x41c8f39463a868d3a88af00cd0fe7102f30e44ec` | Account implementation, salt 0 |

- RPC: `https://rpc.mainnet.chain.robinhood.com`
- Explorer: [robinhoodchain.blockscout.com](https://robinhoodchain.blockscout.com)
- Metadata host: `https://momowallet.app/m/`

## Planned

Base, Ethereum, Arbitrum. The ERC-6551 registry already lives at the same address on these chains; BinderV2 and BinderFactory will be deployed on each.
