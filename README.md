# x-phere.com

The XPHERE Foundation website. A static site — no framework, no build step —
deployed to Firebase Hosting (`xphere-c13f8`) by GitHub Actions on every push to `main`.
A pull request gets its own Firebase preview URL (posted as a comment on the PR).

## Pages

| Path | Page |
| --- | --- |
| `/` | Home |
| `/union.html` | XPHERE Union |
| `/stake.html` | Stake XP (Union Vault) |
| `/ecosystem.html` | Ecosystem |
| `/grant.html` | Grant Program |
| `/security.html` | Official domains and security |
| `/whitepaper.html` | Whitepaper |
| `/docs` | Docs home (`docs.html`); articles under `/docs/*.html` |
| `/404.html` | Not found |

## Old URLs (301, `firebase.json`)

| From | To |
| --- | --- |
| `/staking` | `/stake.html` |
| `/staking.html` | `/stake.html` |
| `/stake` | `/stake.html` |
| `/testnet` | `/docs/testnet-faucet.html` |
| `/testnet.html` | `/docs/testnet-faucet.html` |
| `/thailand` | `/` |
| `/thailand.html` | `/` |
| `/pregrant` | `/grant.html` |
| `/pregrant.html` | `/grant.html` |
| `/grant` | `/grant.html` |
| `/union` | `/union.html` |
| `/security` | `/security.html` |
| `/ecosystem` | `/ecosystem.html` |
| `/whitepaper` | `/whitepaper.html` |
| `/docs/` | `/docs` |
| `/docs/index.html` | `/docs` |

## Search / AI

`robots.txt`, `sitemap.xml`, `llms.txt`, canonical + Open Graph tags on every page,
JSON-LD (Organization, WebSite on `/`; FAQPage on the FAQ docs). Analytics: GTM `GTM-KTJFG43B`, GA4 `G-L0CV67NCQN`.

Generated 2026-12-21.
