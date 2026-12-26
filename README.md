<img src="assets/og.png" alt="MomoWallet" width="100%">

# Momo contracts

The open source smart contracts behind [momowallet.app](https://momowallet.app) and MoneyMomos, live on Robinhood Chain (chain ID 4663).

A Momo Pack is an NFT that owns its own wallet. Put NFTs, tokens and ETH inside, seal it, and the whole bundle sells as one item. Whoever holds the NFT controls everything in it.

[![Contracts](https://github.com/Momowallet/momowallet/actions/workflows/contracts.yml/badge.svg)](https://github.com/Momowallet/momowallet/actions/workflows/contracts.yml)

**Not independently audited.** The contracts have automated tests and internal reviews only. Read [Security](SECURITY.md) and each contract's limits before you rely on them.

## Contracts in use

| Contract | What it does | Address |
| --- | --- | --- |
| [Momo Packs](contracts/binders/MomoPacks.sol) | NFTs with a sealable wallet inside. The current version | [`0x5c67…fc2c`](https://robinhoodchain.blockscout.com/address/0x5c67F4F6Eb7eB2346346A76A91e31FAAeca8fc2c) |
| [MomoLoader](contracts/tools/MomoLoader.sol) | Moves many NFTs and tokens into your own pack in one transaction | [`0x6a4c…d9Da`](https://robinhoodchain.blockscout.com/address/0x6a4c66a383ab4Cf8a56208DB7BDca793Dc50d9Da) |
| [BinderFactory](contracts/collections/BinderCollections.sol) | Lets anyone launch their own Binder collection | [`0x6c33…3B07`](https://robinhoodchain.blockscout.com/address/0x6c3360556013B6550f255a1F5FA6Cc048b123B07) |
| [Pixel Momos](contracts/nfts/PixelMomos.sol) | 10,000-piece NFT collection, given out by airdrop and claim | [`0x6a67…e65a`](https://robinhoodchain.blockscout.com/address/0x6a67f519a241D818C7Ca88C018E1bBCEfE3De65a) |
| [MomoPot](contracts/games/MomoPot.sol) | Holds both players' stakes in a two-player game and pays the winner | [`0xD215…A452`](https://robinhoodchain.blockscout.com/address/0xD21534Ec431DCcaBBEAD5D34684b4d417307A452) |

Source is also here for [MomoPackVault2](contracts/packs/MomoPackVault2.sol) (mystery packs), [MomoDrandVerifier](contracts/packs/MomoDrandVerifier.sol) (public randomness) and [MomoFaucet](contracts/tools/MomoFaucet.sol) (free NFT giveaways). Older versions and every address are in [Deployments](docs/deployments.md).

## Documentation

- [Contract outlines](docs/contracts.md): what each contract does, its main functions, what the owner can change, and its limits
- [How it works](docs/how-it-works.md): wallets, packs, sealing and selling
- [Deployments](docs/deployments.md): every address, and how the source is matched to it
- [Security](SECURITY.md): how to report a problem

## Check that this is the real code

`npm run verify` compiles this source and compares it with the bytecode on Robinhood Chain. GitHub runs the same check on every change.

```bash
git clone https://github.com/Momowallet/momowallet
cd momowallet
npm ci
npm test         # compile and run every test
npm run verify   # compare with the live contracts
```

You need Node.js 20 or newer. The contracts use Solidity 0.8.24 and OpenZeppelin 5.0.2.

## Layout

| Folder | Contents |
| --- | --- |
| `contracts/binders` | Every generation of the pack contract, newest is `MomoPacks.sol` |
| `contracts/collections` | Factory and template for creator collections |
| `contracts/packs` | Mystery packs and the randomness check |
| `contracts/games`, `nfts`, `tools` | MomoPot, Pixel Momos, loader and faucet |
| `contracts/mocks` | Test helpers. Never deploy these |
| `test`, `scripts`, `deployments` | Tests, build and on-chain check, address list |

## License

The contracts, tests and scripts are open source under the [MIT License](LICENSE). The app, website and server are private and not part of this repository. The license doesn't cover the Momo, MomoWallet and MoneyMomos names, logos and artwork.
