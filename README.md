<div align="center">
  <a href="https://x-phere.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg">
      <source media="(prefers-color-scheme: light)" srcset=".github/assets/banner-light.svg">
      <img alt="XPHERE — the XPHERE Foundation's official website and documentation" src=".github/assets/banner-light.svg" width="100%">
    </picture>
  </a>

  <p>
    <a href="https://x-phere.com"><b>Website</b></a> ·
    <a href="https://x-phere.com/docs"><b>Docs</b></a> ·
    <a href="https://x-phere.com/docs/network-info.html">Network info</a> ·
    <a href="https://stake.x-phere.com">Staking</a> ·
    <a href="https://xpscan.io">Explorer</a> ·
    <a href="https://x-phere.com/security.html">Security</a>
  </p>

  <p>
    <a href="https://x-phere.com"><img alt="x-phere.com status" src="https://img.shields.io/website?url=https%3A%2F%2Fx-phere.com&label=x-phere.com&labelColor=161110"></a>
    <a href="https://x-phere.com/docs/network-info.html"><img alt="Mainnet chain ID 20250217" src="https://img.shields.io/badge/Mainnet-20250217-b8001f?labelColor=161110"></a>
    <a href="https://x-phere.com/docs/testnet-faucet.html"><img alt="Testnet chain ID 1998991" src="https://img.shields.io/badge/Testnet-1998991-6e6664?labelColor=161110"></a>
    <a href="https://x-phere.com/docs/evm-compatibility.html"><img alt="EVM Cancun" src="https://img.shields.io/badge/EVM-Cancun-6e6664?labelColor=161110"></a>
  </p>
</div>

XPHERE is an EVM-compatible Layer 1: an Optimized PBFT **Main Chain** finalizes what an xpHash PoW **Proof Chain** produces, with blocks about every second.
This repository is the source of **x-phere.com** — the Foundation's website and its developer documentation.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/stats-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/stats-light.svg">
  <img alt="Block time ~1 s · Max supply 5.5B XP · EVM Cancun · Chain ID 20250217" src=".github/assets/stats-light.svg" width="100%">
</picture>

## Connect

<a href="https://chainlist.org/chain/20250217"><img alt="Add XPHERE Mainnet to your wallet" src="https://img.shields.io/badge/Add_to_wallet-Mainnet-b8001f?style=for-the-badge&labelColor=161110"></a>
<a href="https://chainlist.org/chain/1998991"><img alt="Add XPHERE Testnet to your wallet" src="https://img.shields.io/badge/Add_to_wallet-Testnet-6e6664?style=for-the-badge&labelColor=161110"></a>

| | Mainnet | Testnet |
| --- | --- | --- |
| Network name | `Xphere Mainnet` | `Xphere Testnet` |
| Chain ID | `20250217` · `0x134fe69` | `1998991` · `0x1e808f` |
| Native token | `XP` · 18 decimals | `XPT` · 18 decimals |
| HTTPS RPC | `https://rpc.x-phere.com` | `https://testnet.x-phere.com` |
| WebSocket | `wss://rpc.x-phere.com/ws` | `wss://testnet.x-phere.com/ws/` |
| Explorer | [xpscan.io](https://xpscan.io) · [xp.tamsa.io](https://xp.tamsa.io) | [xpt.tamsa.io](https://xpt.tamsa.io) |
| Faucet | — | [faucet.x-phere.com](https://faucet.x-phere.com) · 10 XPT / address / 24 h |

```bash
curl -s https://rpc.x-phere.com -X POST -H 'Content-Type: application/json' \
  --data '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}'
# {"jsonrpc":"2.0","id":1,"result":"0x134fe69"}
```

> [!IMPORTANT]
> Mainnet is `XP`, testnet is `XPT`. A wallet set to `XP` on chain `1998991` shows the wrong symbol for the network you are signing on.
> The testnet WebSocket needs the trailing slash (`/ws/`) for clients that do not follow redirects.

<details>
<summary><b>Hardhat</b> — <code>hardhat.config.ts</code></summary>

```ts
import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";

const config: HardhatUserConfig = {
  solidity: "0.8.24",
  networks: {
    xphereTestnet: {
      url: "https://testnet.x-phere.com",
      chainId: 1998991,
      accounts: [process.env.PRIVATE_KEY!],
    },
    xphereMainnet: {
      url: "https://rpc.x-phere.com",
      chainId: 20250217,
      accounts: [process.env.PRIVATE_KEY!],
    },
  },
};

export default config;
```

Second endpoints, no API key: `https://en-hkg.x-phere.com`, `https://en-bkk.x-phere.com` (single regional nodes) and Ankr `https://rpc.ankr.com/xphere_mainnet` · `https://rpc.ankr.com/xphere_testnet`.
Full walkthrough: [Developer guide](https://x-phere.com/docs/developer-guide.html)

</details>

## Protocol

```mermaid
flowchart LR
  MIN["Miners<br/>xpHash PoW · IceRiver XP0"] -- "Proof Chain blocks" --> UNI["XPHERE Union<br/>PBFT · round-robin"]
  UNI -- "finalizes" --> MC[("Main Chain<br/>accounts · EVM · ~1 s")]
  MC <-- "JSON-RPC via XEN" --> APP["Wallets · dApps"]
  style MC stroke:#c8223d,stroke-width:2px
```

| Spec | Value |
| --- | --- |
| Consensus | Optimized PBFT (Main Chain) + xpHash PoW (Proof Chain) — [Union validators](https://x-phere.com/docs/union-membership.html) finalize Proof Chain blocks |
| Execution | Cancun-level EVM — `PUSH0`, `TLOAD`/`TSTORE`, `MCOPY`; Prague planned · [compatibility](https://x-phere.com/docs/evm-compatibility.html) |
| Block time | ~1 second |
| Gas price | Floor 25 gwei, ceiling 750 gwei — read `eth_gasPrice` before sending · [gas & fees](https://x-phere.com/docs/gas-and-fees.html) |
| Supply | 5.5 billion XP maximum · [tokenomics](https://x-phere.com/docs/tokenomics.html) |

## Official contracts · Mainnet

| Contract | Address |
| --- | --- |
| XPStakingVault | [`0xaE4435bB474716E130be2aC8e6C244f171451064`](https://xpscan.io/address/0xaE4435bB474716E130be2aC8e6C244f171451064) |
| RewardDistributor | [`0x24C5912B63a8B41DA80EBDC2115949fcbb41Fddf`](https://xpscan.io/address/0x24C5912B63a8B41DA80EBDC2115949fcbb41Fddf) |
| WXP | [`0x780E8c0443F6d702De0c72650648C7CAA591e8f0`](https://xpscan.io/address/0x780E8c0443F6d702De0c72650648C7CAA591e8f0) |
| Timelock (48 h) | [`0x0737B4EEB4dA0920cE7CeE2D1eF64E0f57211F4E`](https://xpscan.io/address/0x0737B4EEB4dA0920cE7CeE2D1eF64E0f57211F4E) |

> [!CAUTION]
> Check an address against [Staking contracts](https://x-phere.com/docs/staking-contracts.html) before you interact with it. Never trust one pasted in a DM, a comment or an unofficial site.

## Documentation

| Build | Run a node | APIs | Network |
| --- | --- | --- | --- |
| [Developer guide](https://x-phere.com/docs/developer-guide.html) | [Overview](https://x-phere.com/docs/nodes.html) | [JSON-RPC](https://x-phere.com/docs/json-rpc.html) | [Network info](https://x-phere.com/docs/network-info.html) |
| [Smart contracts](https://x-phere.com/docs/smart-contracts.html) | [Requirements](https://x-phere.com/docs/nodes-requirements.html) | [XPHERE RPC](https://x-phere.com/docs/xphere-rpc.html) | [Public endpoints](https://x-phere.com/docs/public-endpoints.html) |
| [Token standards](https://x-phere.com/docs/token-standards.html) | [Install XEN](https://x-phere.com/docs/nodes-install-xen.html) | [Explorer API](https://x-phere.com/docs/explorer-api.html) | [Network upgrades](https://x-phere.com/docs/network-upgrades.html) |
| [Wallet setup](https://x-phere.com/docs/wallet-setup.html) | [Endpoint node](https://x-phere.com/docs/nodes-endpoint-node.html) | [JavaScript API](https://x-phere.com/docs/javascript-api.html) | [Staking](https://x-phere.com/docs/staking.html) |
| [Testnet faucet](https://x-phere.com/docs/testnet-faucet.html) | [Snapshots](https://x-phere.com/docs/nodes-snapshots.html) | [Glossary](https://x-phere.com/docs/glossary.html) | [Mining](https://x-phere.com/docs/mining.html) |

## Security

Report vulnerabilities to **security@x-phere.com** with the subject prefix `[SECURITY]` — not in a public issue.
Scope, disclosure and every verified official property: [Security policy](https://x-phere.com/docs/security.html) · [`security.txt`](https://x-phere.com/.well-known/security.txt)

## This repository

A static site with no framework. Every push to `main` is deployed to **x-phere.com** by Vercel; pull requests get a preview deployment.

```text
index.html  union  stake  ecosystem  grant  security  whitepaper   pages (*.html)
docs.html · docs/                     documentation home and articles
assets/                               css · js · fonts · media · vendor (self-hosted libraries)
.well-known/security.txt              RFC 9116
vercel.json                           build, redirects, headers
sitemap.xml · robots.txt · llms.txt   search and AI crawlers
```

<details>
<summary>Redirects kept in <code>vercel.json</code></summary>

| From | To |
| --- | --- |
| `docs.x-phere.com/*` | the matching page under `x-phere.com/docs` (unknown paths → `/docs`) |
| `/staking` · `/stake` | `/stake.html` |
| `/testnet` | `/docs/testnet-faucet.html` |
| `/pregrant` · `/grant` | `/grant.html` |
| `/union` · `/security` · `/ecosystem` · `/whitepaper` | the matching `.html` page |
| `/thailand` | `/` |

Preview locally with any static server, e.g. `python3 -m http.server 8080` — redirects and the `/docs` rewrite only run on Vercel.

</details>

## Community

[X](https://x.com/Xphere_official) · [Telegram](https://t.me/Xphere_official) · [Discord](https://discord.gg/NYMUApRKYp) · [GitHub](https://github.com/xpherechain) · contact@x-phere.com

<sub>Maintained by the XPHERE Foundation.</sub>
