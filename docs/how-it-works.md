# How it works

## Every NFT can have a wallet

[ERC-6551](https://eips.ethereum.org/EIPS/eip-6551) gives any ERC-721 NFT its own wallet address, worked out from the NFT's contract and token number. Whoever holds the NFT controls the wallet. Sell the NFT and control moves with it. The NFT's creator doesn't need to do anything.

## Packs

```
Your wallet ── holds ──▶ Momo Pack #12 ── controls ──▶ the pack's wallet
                                                        ├─ NFTs
                                                        ├─ tokens
                                                        └─ ETH
```

1. **Mint.** You get an NFT, and its wallet is created in the same transaction.
2. **Fill.** Send things to the pack's wallet, or use MomoLoader to move many at once.
3. **Seal.** The holder can't unseal it before the date they pick. After that it stays sealed until they open it.
4. **Sell.** Marketplaces can move the pack only while it is sealed. Buyers should check what's in its wallet right before they pay.
5. **Open.** After the date, the holder unseals it and takes things out.

## Pictures and details

`tokenURI` points to a Momo server that reads the pack's wallet and draws what's inside. That server is private. If it went offline, pictures would stop loading, but the packs and their contents would stay under their holders' control on chain.

## Signed passes

Minting a pack or claiming a Pixel Momo needs a pass signed by Momo, which keeps bots out. Each pass works once, for one wallet and one amount, and lasts an hour at most. A pass can't move anything you own.
