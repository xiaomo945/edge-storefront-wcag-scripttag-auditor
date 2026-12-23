# Storefront WCAG 2.2 & Orphan ScriptTag Auditor (Microsoft Edge Add-on)

Lightweight zero-background-bloat Edge MV3 Side Panel & Popup extension for e-commerce operators and frontend teams:

- **SF1 extension license · $29 one-time:** [Unlock the Edge extension's remediation export](https://www.creem.io/product/prod_6gtRYAOMwmIxH80b8edzJd).
- **OD1 custom theme diff · $249 one-time:** [View fixed-scope checkout](https://www.creem.io/product/prod_OQNEmEEhztnCEnPstrM0f). This is the 48-hour overlay-to-native accessibility engineering diff for one store, with Liquid and CSS guidance. It is separate from the free cutover report example. See the [keyboard-tested synthetic storefront section](examples/od1-synthetic-section.html) for an example of a skip link, visible focus and native disclosure.
- [BP1 all-access option](https://tryouraitools.com/kit/?utm_source=github&utm_medium=readme&utm_campaign=edge_storefront_wcag_scripttag_auditor) lists the included products and scope.
- **Free Zero-Upload Browser Tools & Walkthrough**: [Shopify EAA WCAG 2.2 AA & EU GPSR Self-Check](https://tryouraitools.com/tools/shopify-eaa-wcag-self-check/?utm_source=github&utm_medium=readme&utm_campaign=edge_storefront_wcag_scripttag_auditor) · [All Compliance Kits](https://tryouraitools.com/kit/?utm_source=github&utm_medium=readme&utm_campaign=edge_storefront_wcag_scripttag_auditor) · [📺 30s Demo Video (`MP4`)](https://github.com/xiaomo945/eaa-wcag-source-linter/releases/download/v1.0.0/B2B_Short_02_Shopify_EAA_WCAG_1080x1920_60fps.mp4)

- **Live Storefront WCAG 2.2 Audit (Free)**: Scans active tab DOM via on-demand Manifest V3 least-privilege permissions (`activeTab`, `scripting`, `storage`, `sidePanel` — local license state & side panel display only, zero broad host permissions, zero external uploads) for missing image `alt`, unlabeled inputs, non-semantic clickable `div`/`span`, icon-only buttons lacking `aria-label`, skipped heading order, missing `<main>` landmark, and deceptive overlay scripts (`userway`, `accessibe`, `equalweb`).
- **March-2027 Shopify Orphan ScriptTag Detector (Free)**: Flags legacy CDN scripts left behind by uninstalled apps (`Judge.me`, `Loox`, `Klaviyo`, `Privy`, `Yotpo`, `Omnisend`, `Hextom`, `PushOwl`) and synchronous render-blocking `<head>` scripts lacking `async`/`defer`.
- **Pro Remediation Export (`SF1 $29` / `BP1 $149` Offline Ed25519)**: Unlocks downloadable Markdown remediation & cleanup checklists verified locally via WebCrypto Ed25519 (`prod_6gtRYAOMwmIxH80b8edzJd`).

**Planning an app-embed cutover?** See the [synthetic migration acceptance report](examples/shopify-app-embed-cutover-report.md) for how to record a clean replacement, overlapping scripts, missing evidence and repeated activation. Start with one theme and two representative shopper actions.

## Free Online Companion Utility (Zero Upload)

- **WCAG Overlay Risk & Zero-CLS GPC Speed Checker**: https://tryouraitools.com/tools/wcag-overlay-risk-gpc-speed-checker/?utm_source=github&utm_medium=readme&utm_campaign=edge_storefront_wcag_scripttag_auditor (client-side HTML/overlay & 2027 California AB 566 Sec-GPC check)
- **Public 2027 Zero-Upload Toolkit Gist**: https://gist.github.com/xiaomo945/5741533cfd8a7bc8ec312853a1c6e551
- **Free 1-Page 2027 US State Privacy & GPC Compliance Checklist (Gist)**: https://gist.github.com/xiaomo945/db5c193e8767d55c31216ef53f053bac
- **Free 1-Page 2027 WCAG 2.2 AA & US Global Privacy Control (GPC) 14-Point Quick Audit (Gist)**: https://gist.github.com/xiaomo945/c5a9ceceee9a8b75d47d66891266d3d4
- **All 10 Free 2027 Compliance & Accessibility Checklists (Master Index Gist)**: https://gist.github.com/xiaomo945/1f9313d6413dcced0ee33b0f5e3bfce5

Disclaimer: Static engineering self-audit utility only; does not constitute formal legal or accessibility certification.

## Open Research Dataset (Study #09 - Jan 1, 2027 US Privacy & Accessibility Overlay Audit)
- **100 US Brand `Sec-GPC` & `/.well-known/gpc.json` Benchmark**: 80% omit `/.well-known/gpc.json`, 0% emit `Vary: Sec-GPC`, 4.6x vertical readiness gap, plus 5 major brands running third-party accessibility overlays.
- **Open Dataset & Charts (Public Gist + 100-Row Raw CSV)**: https://gist.github.com/xiaomo945/f9f5dbbf12c6540259ae68f24b4d5888
