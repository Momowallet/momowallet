# MomoWallet

**Every NFT is a wallet. Bundle NFTs into one and sell the set as a single item.**

[momowallet.app](https://momowallet.app) · Live on Robinhood Chain (4663)

MomoWallet is a consumer app built on [ERC-6551](https://eips.ethereum.org/EIPS/eip-6551) token bound accounts. Open any NFT and use the wallet that belongs to it. Pack NFTs into a **Binder**, and the whole bundle trades on OpenSea as one NFT. No coding, and no permission needed from the NFT's creator.

## What it does

| Feature | What you get |
| --- | --- |
| **Activate** | Any ERC-721's wallet works instantly, before, during or after its mint. Nothing to set up on the collection. |
| **View** | See exactly what an NFT's wallet holds. Contents are read from the chain, never from user claims. |
| **Move** | Drag and drop NFTs and tokens in, out, or to another address. |
| **Binder** | Bundle up to 25 NFTs into one NFT. Choose how long it stays bound (or not at all). It is sellable the moment it is made, and the buyer gets everything inside. |
| **Binder picture** | Auto tiles of the contents (1 to 25), or a custom JPG, PNG, GIF, WebP or MP4 pinned to IPFS. |
| **Collection maker** | Anyone launches a branded Binder collection: price, royalty, supply, who can mint, and on-chain content rules. |

## How it works

```
 Your wallet ──owns──▶ Binder NFT #12 ──controls──▶ Binder's wallet (ERC-6551 account)
                                                        ├─ MoneyMomo #143
                                                        ├─ NFT #22
                                                        └─ tokens …
 Sell Binder #12 on OpenSea  ──▶  the buyer now controls the wallet and everything in it
```

1. Each Binder is an ERC-721 minted with its own ERC-6551 account (Tokenbound v3, salt 0).
2. The holder moves NFTs into that account and can lock it until a time they choose.
3. Metadata is served by `momowallet.app/m/<contract>/<id>`, which reads the account's real holdings and draws the picture.
4. Marketplaces show the Binder as one item. Whoever holds it controls the account.

More detail: [docs/how-it-works.md](docs/how-it-works.md)

## Contracts

| Contract | Purpose | Address (Robinhood Chain) |
| --- | --- | --- |
| [`BinderV2`](contracts/BinderV2.sol) | The shared Binder collection | [`0x69ca0f1af0958eb2126ce43d42da2c6fc1db7577`](https://robinhoodchain.blockscout.com/address/0x69ca0f1af0958eb2126ce43d42da2c6fc1db7577) (verified) |
| [`BinderFactory`](contracts/BinderCollections.sol) | Launches creator Binder collections | [`0x6c3360556013b6550f255a1f5fa6cc048b123b07`](https://robinhoodchain.blockscout.com/address/0x6c3360556013b6550f255a1f5fa6cc048b123b07) |
| ERC-6551 Registry | Canonical registry | `0x000000006551c19487814612e58FE06813775758` |
| Tokenbound v3 account | Account implementation | `0x41c8f39463a868d3a88af00cd0fe7102f30e44ec` |

Full list: [docs/deployments.md](docs/deployments.md)

## Trust and safety

- **Verified contents.** Pictures, traits and descriptions list only NFTs the Binder's account actually holds on-chain.
- **No custody.** MomoWallet never holds your NFTs. Everything stays in wallets you or your Binder control.
- **Free signatures.** Changing a Binder's picture is a free signed message, not a transaction.
- **Moderation.** Custom pictures can be reported; reviewed pictures can be taken down without touching the NFTs.

Found a vulnerability? See [SECURITY.md](SECURITY.md).

## Roadmap

- [x] Wallet activation and viewing
- [x] Binders: create, lock, unbind, sell on OpenSea
- [x] Drag-and-drop moves
- [x] Custom Binder pictures on IPFS
- [ ] Collection maker launch page
- [ ] Base, Ethereum and Arbitrum
- [ ] "List your collection" for creators

## License

Contracts are [MIT](LICENSE). The app and server code are private.
