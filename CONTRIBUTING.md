# Contributing

Bug reports, tests and documentation fixes are welcome.

1. Fork the repository and make a branch.
2. Run `npm ci`, then `npm test`.
3. Open a pull request that says what changed and why.

Contracts that are already deployed can't be changed, and `npm run verify` checks that their source here still matches the chain. Put improvements in a new file.

For anything that could put people's NFTs or money at risk, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
