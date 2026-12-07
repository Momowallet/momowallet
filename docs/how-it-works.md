# How MomoWallet works

## NFT wallets (ERC-6551)

Every ERC-721 token has a wallet address computed from five values: the account implementation, a salt, the chain id, the NFT contract and the token id. MomoWallet uses the canonical ERC-6551 registry and the Tokenbound v3 implementation with salt `0`.

- The address exists before the account is deployed, even for token ids that are not minted yet.
- The account is deployed on first use. Activating a whole collection costs its creator nothing.
- Whoever holds the NFT controls the account. Sell the NFT and control moves with it.
- No change to the NFT contract and no permission from its creator.

## Binders

A Binder is an NFT whose own account holds other NFTs.

1. **Mint** — `BinderV2.mint(qty)` mints Binders and creates each one's account.
2. **Fill** — the holder sends NFTs into the Binder's account (one or two wallet approvals).
3. **Bind (optional)** — the account is locked with `lock(timestamp)` until a time the holder picks. Nothing can leave until then, not even by the holder.
4. **Sell** — the Binder trades like any NFT. The contract blocks sending a Binder into its own account.
5. **Unbind** — the holder moves the contents back to their wallet.

## Metadata and pictures

`tokenURI` points to `https://momowallet.app/m/<contract>/<id>`. The server:

- reads the account's holdings from the chain and Blockscout,
- draws a grid of 1 to 25 tiles in the order the holder picked (a signed, free message),
- or uses the holder's custom picture pinned to IPFS (JPG, PNG, GIF, WebP, MP4 up to 15 MB),
- lists verified contents as traits, and asks OpenSea to refresh after every change.

Signed requests must come from the Binder's current holder and expire after 10 minutes.

## Creator collections

`BinderFactory.launch(params, rules)` deploys a `BinderCollection` owned by the creator.

| Setting | Options |
| --- | --- |
| Who can mint | Anyone · holders of a chosen NFT · allowlist (Merkle root) |
| Price and royalty | Any price; royalty up to 10% (ERC-2981) |
| Supply | Fixed max or unlimited; optional limit per wallet |
| Content rules | Up to 5 rules of "at least N NFTs from collection X", checked on-chain |
| Enforcement | Block sales of Binders that break the rules, or show it only |

Rules are fixed at launch so buyers can trust them. The platform fee starts at 0% and is capped at 5% of mint fees.
