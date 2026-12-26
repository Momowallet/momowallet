# Deployments

Robinhood Chain, chain ID 4663. [Explorer](https://robinhoodchain.blockscout.com)

## In use

| Contract | Address | Source | Match |
| --- | --- | --- | --- |
| Momo Packs | [`0x5c67F4F6Eb7eB2346346A76A91e31FAAeca8fc2c`](https://robinhoodchain.blockscout.com/address/0x5c67F4F6Eb7eB2346346A76A91e31FAAeca8fc2c) | [MomoPacks.sol](../contracts/binders/MomoPacks.sol) | Exact |
| MomoLoader (Momo Packs) | [`0x6a4c66a383ab4Cf8a56208DB7BDca793Dc50d9Da`](https://robinhoodchain.blockscout.com/address/0x6a4c66a383ab4Cf8a56208DB7BDca793Dc50d9Da) | [MomoLoader.sol](../contracts/tools/MomoLoader.sol) | Exact |
| Pixel Momos | [`0x6a67f519a241D818C7Ca88C018E1bBCEfE3De65a`](https://robinhoodchain.blockscout.com/address/0x6a67f519a241D818C7Ca88C018E1bBCEfE3De65a) | [PixelMomos.sol](../contracts/nfts/PixelMomos.sol) | Exact |
| MomoPot | [`0xD21534Ec431DCcaBBEAD5D34684b4d417307A452`](https://robinhoodchain.blockscout.com/address/0xD21534Ec431DCcaBBEAD5D34684b4d417307A452) | [MomoPot.sol](../contracts/games/MomoPot.sol) | Exact |
| BinderFactory | [`0x6c3360556013B6550f255a1F5FA6Cc048b123B07`](https://robinhoodchain.blockscout.com/address/0x6c3360556013B6550f255a1F5FA6Cc048b123B07) | [BinderCollections.sol](../contracts/collections/BinderCollections.sol) | Code |
| BinderCollection template | [`0xc212930A6987efb5969bfb0d8d1E78dc0b44137c`](https://robinhoodchain.blockscout.com/address/0xc212930A6987efb5969bfb0d8d1E78dc0b44137c) | [BinderCollections.sol](../contracts/collections/BinderCollections.sol) | Code |

## Older versions

NFTs on these contracts still work and still belong to their holders. New packs use Momo Packs.

| Contract | Address | Source | Match |
| --- | --- | --- | --- |
| Binders by Momo | [`0xA8aC6Aaa1cDee4D094DAf2d8c7289c9652D3A3A1`](https://robinhoodchain.blockscout.com/address/0xA8aC6Aaa1cDee4D094DAf2d8c7289c9652D3A3A1) | [BindersByMomo.sol](../contracts/binders/BindersByMomo.sol) | Exact |
| BinderV31 | [`0x2427bAE5CE4e964a5435E4D968661f1775983294`](https://robinhoodchain.blockscout.com/address/0x2427bAE5CE4e964a5435E4D968661f1775983294) | [BinderV31.sol](../contracts/binders/BinderV31.sol) | Code |
| BinderV3 | [`0x3f2C7763b2A0390A08fA399028f7Bbb205E615b2`](https://robinhoodchain.blockscout.com/address/0x3f2C7763b2A0390A08fA399028f7Bbb205E615b2) | [BinderV3.sol](../contracts/binders/BinderV3.sol) | Code |
| BinderV2 | [`0x69ca0F1AF0958Eb2126Ce43d42DA2C6FC1dB7577`](https://robinhoodchain.blockscout.com/address/0x69ca0F1AF0958Eb2126Ce43d42DA2C6FC1dB7577) | [BinderV2.sol](../contracts/binders/BinderV2.sol) | Code |
| MomoLoader (BinderV31) | [`0x3D20Ad73480aBc66C72152491CD961DB3222dF76`](https://robinhoodchain.blockscout.com/address/0x3D20Ad73480aBc66C72152491CD961DB3222dF76) | [MomoLoader.sol](../contracts/tools/MomoLoader.sol) | Code |

The first Binder contract, `0x82c5C33F811F098Ee48f3C64Ba7FD29B2cB6C2B4`, is retired. Its source isn't in this repository.

## Unused duplicates

Extra copies that were deployed and never put to use. Don't use them.

| Contract | Address | Source | Match |
| --- | --- | --- | --- |
| Pixel Momos (duplicate) | [`0x27204E1A0FE2B4F9ff21EA319DDB8B63A2599fD0`](https://robinhoodchain.blockscout.com/address/0x27204E1A0FE2B4F9ff21EA319DDB8B63A2599fD0) | [PixelMomos.sol](../contracts/nfts/PixelMomos.sol) | Exact |
| BinderV31 (duplicate) | [`0x54767A96b22e4beeDa30826Cd62D46E410800e58`](https://robinhoodchain.blockscout.com/address/0x54767A96b22e4beeDa30826Cd62D46E410800e58) | [BinderV31.sol](../contracts/binders/BinderV31.sol) | Code |

## Related contracts we didn't write

| Contract | Address |
| --- | --- |
| MoneyMomos collection (OpenSea's SeaDrop contract) | `0x2cFc8D1a8CDd573CF80B613275Efe4B19C091ef4` |
| ERC-6551 registry | `0x000000006551c19487814612e58FE06813775758` |
| Tokenbound v3 wallet, used by BinderV2 and creator collections | `0x41C8f39463A868d3A88af00cd0fe7102F30E44eC` |

## Not listed as deployed

MomoPackVault2, MomoDrandVerifier and MomoFaucet have source and tests here, and no address is listed for them.

## What "match" means

`npm run verify` compiles the source and compares it with the live bytecode. Values set at deployment are left out of the comparison.

- **Exact:** the bytecode is identical, including the compiler's fingerprint of the source files.
- **Code:** every instruction is identical. Only the fingerprint differs, which happens when the source files had different names or comments at deployment.

Compiler settings: Solidity 0.8.24, optimizer on with 200 runs, EVM version `paris`, OpenZeppelin 5.0.2.
