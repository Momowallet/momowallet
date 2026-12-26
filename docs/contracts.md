# Contract outlines

Each outline lists what the contract does, the functions people use, what its owner can change, and its known limits. The source is the final word.

[Momo Packs](#momo-packs) · [MomoLoader](#momoloader) · [Binder collections](#binder-collections) · [Mystery packs](#mystery-packs) · [MomoPot](#momopot) · [Pixel Momos](#pixel-momos) · [MomoFaucet](#momofaucet) · [Older versions](#older-versions)

## Momo Packs

[`contracts/binders/MomoPacks.sol`](../contracts/binders/MomoPacks.sol), contract name `BinderV5`. ERC-721 with ERC-2981 royalties.

Each pack is an NFT with its own ERC-6551 wallet (`BinderAccount`). The code calls a pack a Binder, its earlier name.

**The wallet can only send its own things out.** It can't approve anyone, can't sign messages, and can't call other functions, so no third party can pull anything from it. The holder unseals a pack before taking things out.

| Function | Who | What it does |
| --- | --- | --- |
| `mint(qty, deadline, sig)` | Anyone with a pass | Mints 1 to 10 packs. Needs a one-time pass signed by Momo |
| `bind(id, until)` | Holder | Seals it until a fixed date that can never change |
| `bindFlex(id, until)` | Holder | Seals it with a date that can be extended, and that ends when the pack changes hands |
| `bindVault(id, until)` | Holder | Seals it and blocks sales and transfers until the date |
| `extend(id, until)` | Holder | Moves the date later. Flexible seals and vaults only |
| `unbind(id)` | Holder | Opens it after the date |
| `setShowcase(id, contracts, ids)` | Holder | Picks which NFTs inside appear on the picture |
| `burnEmpty(id, tokens)` | Holder | Burns an empty, open pack |

**Protection for buyers**

- Marketplaces can move a pack only while it is sealed.
- Sealing gives the pack a new token number, so listings and offers made before it was sealed can't fill. Buyers should still check the wallet's contents right before they pay.
- A seal lasts 364 days at most.
- A pack can't be placed inside itself, directly or through other NFT wallets.

**The owner can** set the mint fee (0.01 ETH at most) and who receives it, set royalties (10% at most), open or close minting, change the pass signer, and change the metadata address. **The owner can't** move, open or empty anyone's pack.

**Limits**

- Pictures and descriptions come from a server, so check the wallet's contents on chain before buying.
- Minting depends on Momo's pass signer being online. Everything else works without Momo.
- `burnEmpty` always checks for ETH and for other packs. It checks other tokens only if you list them. Anything left in a burned pack is lost.

## MomoLoader

[`contracts/tools/MomoLoader.sol`](../contracts/tools/MomoLoader.sol)

`load(id, nftContracts, nftIds, tokens, amounts)` moves NFTs, tokens and ETH from your wallet into a pack you hold, in one transaction. It moves things only from the caller, and only into the caller's own pack.

There is no owner, no upgrade and no fee. Each loader works with one pack contract, fixed at deployment. You approve it for each collection first.

## Binder collections

[`contracts/collections/BinderCollections.sol`](../contracts/collections/BinderCollections.sol)

`BinderFactory.launch(params, rules)` creates a `BinderCollection` owned by the person who calls it. Creators choose the price, royalty (10% at most), supply, limit per wallet, who can mint (anyone, holders of an NFT, or an allowlist), and up to 5 content rules such as "at least 3 NFTs from this collection inside". Rules are checked on chain and fixed at launch.

**The creator can** change the price, royalty, minting access, limit per wallet and description later, and can close minting.

**The factory owner can** set a platform share of mint fees (5% at most) and change the metadata address. Both apply to existing collections too. The factory owner can't mint from, own or empty a creator's collection.

**Limits:** these collections use the Tokenbound v3 wallet, not the restricted wallet that Momo Packs use. They don't have the newer sealing rules.

## Mystery packs

[`contracts/packs/MomoPackVault2.sol`](../contracts/packs/MomoPackVault2.sol) and [`MomoDrandVerifier.sol`](../contracts/packs/MomoDrandVerifier.sol)

A creator deposits prizes and seals a drop. Holders send a pack to the vault to open it, and get it back with the prizes inside.

- **Random packs** are decided by [drand](https://drand.love), a public randomness service, using a round that nobody can know when the pack is opened. `MomoDrandVerifier` checks drand's signature on chain.
- **Hidden packs** are assigned in advance by the creator and proven with a Merkle root.
- Packs in a drop are settled in the order they were opened, so nobody can re-roll by finishing out of order.
- Once a drop is sealed, neither the creator nor the owner can take prizes out except by opening packs.
- A prize that can't be delivered waits for its owner and can be claimed later.

**The owner can** allow more pack collections. An allowed collection can never be removed.

**Limits:** 25 prizes per pack and 5,000 per drop. If no drand round is delivered for 30 days, a backup draw based on a block hash is available, which is weaker randomness.

## MomoPot

[`contracts/games/MomoPot.sol`](../contracts/games/MomoPot.sol)

Holds what two players put up for one game: NFTs, ERC-1155 items, ETH, or an approved coin.

1. The host opens a table with `openTable`.
2. A guest answers with `makeOffer`.
3. The host picks one with `acceptOffer`. Both stakes lock.
4. The referee (the game server) signs the result, and anyone can submit it with `settle`. A player can also `concede`, or both can `agreeVoid`.
5. Players collect with `claim`, or `withdraw` to another wallet.

**Safeguards**

- A result can only pay the host, pay the guest, or return both stakes. Nobody can send a stake to a third wallet.
- A result names one table and both players, so it can't be reused.
- If there is no result after 3 days, anyone can call `rescue` and both stakes go back.
- Pausing stops new games only. Ending games and collecting always work.
- There are no fees.

**The owner can** change the referee, pause new games, and choose which coins are accepted.

**Limits:** players trust the referee. A dishonest or stolen referee key could name the wrong winner, and the owner can change the referee during a game.

## Pixel Momos

[`contracts/nfts/PixelMomos.sol`](../contracts/nfts/PixelMomos.sol)

ERC-721 with a fixed maximum of 10,000. `airdrop(addresses)` is for the owner. `claim(qty, deadline, sig)` needs a one-time pass signed by Momo.

**The owner can** airdrop up to the maximum, open or close claims, change the pass signer, set royalties (10% at most), and change the metadata address. **The owner can't** mint past 10,000 or move anyone's NFT.

## MomoFaucet

[`contracts/tools/MomoFaucet.sol`](../contracts/tools/MomoFaucet.sol)

Gives away NFTs from one collection, a few per wallet. Claims need a one-time pass. NFTs come from the faucet itself or straight from a holder wallet that approved it. The owner can take back unclaimed NFTs, pause claims, and change the limit and the pass signer.

## Older versions

NFTs minted on these contracts still belong to their holders and still work on chain. New packs use Momo Packs.

| Version | What changed |
| --- | --- |
| [BinderV2](../contracts/binders/BinderV2.sol) | Shared collection using the Tokenbound v3 wallet. The contract never blocks a sale, so an unlocked Binder can be emptied before it sells |
| [BinderV3](../contracts/binders/BinderV3.sol) | Restricted wallet, sealing, and marketplace sales only while sealed |
| [BinderV31](../contracts/binders/BinderV31.sol) | One-time mint passes and time vaults |
| [Binders by Momo](../contracts/binders/BindersByMomo.sol) | Same as BinderV31 with a new collection name |
| [Momo Packs](../contracts/binders/MomoPacks.sol) | New token number on every seal, flexible seals, 364-day maximum, loop checks across other NFT wallets, burning empty packs |
