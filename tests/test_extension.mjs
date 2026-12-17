import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { auditRawHtmlString, buildRemediationMarkdown } from '../src/auditCore.mjs';
import { verifyOfflineLicenseKeyWeb } from '../src/licenseVerifierWeb.mjs';

function signKey(payloadObj, { prefix = 'SF1', privateKey }) {
  const b64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.sign(null, Buffer.from(`${prefix}.${b64}`, 'utf8'), privateKey).toString('base64url');
  return `${prefix}.${b64}.${sig}`;
}

test('Storefront HTML auditor detects WCAG 2.2 issues, overlay script & orphan Shopify ScriptTags', () => {
  const html = `<!doctype html><html><head>
    <script src="https://cdn.judge.me/widget_preloader.js"></script>
    <script src="https://cdn.userway.org/widget.js"></script>
  </head><body>
    <h1>Shop</h1><h3>Sale</h3>
    <img src="/banner.jpg" />
    <div onclick="buy()">Buy</div>
    <input id="email" type="email" />
  </body></html>`;

  const res = auditRawHtmlString(html, 'https://demo-shop.myshopify.com');
  assert.ok(res.metrics.wcagErrors >= 4);
  assert.equal(res.metrics.scriptTagIssues, 2);
  assert.ok(res.scriptFindings.some((f) => f.appGuess.includes('Judge.me')));

  const wcagCats = new Set(res.wcagFindings.map((f) => f.category));
  assert.ok(wcagCats.has('WCAG_1_1_1'));
  assert.ok(wcagCats.has('WCAG_1_3_1'));
  assert.ok(wcagCats.has('WCAG_2_1_1'));
  assert.ok(wcagCats.has('EAA_OVERLAY_RISK'));
  assert.ok(wcagCats.has('WCAG_1_3_1_LANDMARK'));
  assert.ok(wcagCats.has('WCAG_1_3_1_HEADING'));

  const md = buildRemediationMarkdown(res);
  assert.ok(md.includes('Judge.me'));
});

test('WebCrypto Ed25519 verifier unlocks SF1 & BP1 keys and rejects legacy ST1 & tampered keys', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubHex = Buffer.from(publicKey.export({ format: 'der', type: 'spki' })).subarray(-32).toString('hex');

  const kSf1 = signKey({ holder: 'merchant@example.org', id: 'sf1_1', exp: '2027-09-01' }, { prefix: 'SF1', privateKey });
  const okSf1 = await verifyOfflineLicenseKeyWeb(kSf1, { publicKeyHex: pubHex, todayIso: '2026-12-17' });
  assert.equal(okSf1.valid, true);
  assert.equal(okSf1.family, 'SF1');
  assert.equal(okSf1.productId, 'prod_6gtRYAOMwmIxH80b8edzJd');

  const kBp1 = signKey({ holder: 'agency@example.org', id: 'bp1_1', exp: '2027-09-01' }, { prefix: 'BP1', privateKey });
  const okBp1 = await verifyOfflineLicenseKeyWeb(kBp1, { publicKeyHex: pubHex, todayIso: '2026-12-17' });
  assert.equal(okBp1.valid, true);
  assert.equal(okBp1.family, 'BP1');

  const wrongPrefix = signKey({ holder: 'x@example.org', exp: '2027-09-01' }, { prefix: 'ST1', privateKey });
  assert.equal((await verifyOfflineLicenseKeyWeb(wrongPrefix, { publicKeyHex: pubHex })).valid, false);
  assert.equal((await verifyOfflineLicenseKeyWeb(`${kSf1}x`, { publicKeyHex: pubHex })).valid, false);
});
