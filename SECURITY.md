# Security

## Status

These contracts have automated tests and internal reviews. **No independent firm has audited them.** They are not upgradeable, so a fix means deploying a new version.

## Reporting a problem

Please don't post vulnerabilities in a public issue. Message [@momowallet on GitHub](https://github.com/Momowallet) or open an issue that says only "security contact needed", with no details, and we'll arrange a private channel.

Include the contract, the steps to reproduce it, and what an attacker could do.

## Scope

- Contracts in `contracts/`, except `contracts/mocks`
- The deployed addresses in [docs/deployments.md](docs/deployments.md)

The ERC-6551 registry, the Tokenbound v3 wallet and OpenZeppelin are third-party code. Report problems in those to their maintainers.
