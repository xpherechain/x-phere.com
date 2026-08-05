# x-phere.com

The XPHERE Foundation website. A static site — no framework, no build step —
deployed to Firebase Hosting.

XPHERE is a dual-chain Layer 1: a Main Chain running optimized PBFT for
1-second finality, and a Proof Chain secured by xpHash proof of work.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Home — network parameters, tokenomics, participation, ecosystem |
| `union.html` | XPHERE Union, the validator group |
| `staking.html` | XP Union Vault — how staking works, parameters, contracts |
| `security.html` | Official domains and vulnerability reporting |
| `grant.html` | Grant Program |
| `testnet.html` | Testnet |
| `thailand.html` | Thai landing page |
| `404.html` | Not found |

## Structure

```
css/
  style.css        marketing sections
  page.css         data-dense layer for the protocol pages
  pretendard.css   font faces
  slick.css        carousel
  aos.css          scroll animation
  woff/ woff2/     Pretendard webfonts
js/
  xphere-live.js   live mainnet readout, clipboard, add-to-wallet
  common.js        navigation
  jquery / slick / aos / SmoothScroll
images/ video/     assets
```

### Live network readout

`js/xphere-live.js` reads block height, council size and base fee straight from
the public mainnet JSON-RPC, which allows cross-origin requests. It fails over
between endpoints and falls back to the static markup already in the DOM, so
every page stays readable with JavaScript disabled or the RPC unreachable.

Network parameters are documented at
[docs.x-phere.com/references/network-info](https://docs.x-phere.com/references/network-info).

## Local development

Serve the directory over HTTP — opening the files directly with `file://` will
break the fetches and some relative paths.

```bash
python3 -m http.server 8000
# or
npx serve .
```

Then open <http://localhost:8000>.

## Deployment

Pushing to `main` deploys to production through
`.github/workflows/firebase-hosting-merge.yml`. Pull requests get a Firebase
preview channel from `firebase-hosting-pull-request.yml`.

Redirects and hosting behaviour live in `firebase.json`.

## Contributing

Content on this site must match the protocol documentation at
[docs.x-phere.com](https://docs.x-phere.com). If a figure here disagrees with
the docs or the chain, the docs and the chain win — please open an issue rather
than changing one side in isolation.

## Security

Report vulnerabilities privately to **security@x-phere.com** with the subject
prefixed `[SECURITY]`. Do not open a public issue for a suspected
vulnerability. See [`/security.html`](security.html) and
[`.well-known/security.txt`](.well-known/security.txt).

The list of official XPHERE domains is published at
<https://x-phere.com/security.html>. Anything not on that list is not ours.

## Third-party

Pretendard is licensed under the SIL Open Font License 1.1 (see the header of
`css/pretendard.css`). jQuery, slick, AOS and SmoothScroll retain their own
license headers.

Site content and articles are © XPHERE Foundation. All rights reserved.
