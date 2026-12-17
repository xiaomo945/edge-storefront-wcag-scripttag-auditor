/**
 * Storefront WCAG 2.2 & Shopify March-2027 Orphan ScriptTag Auditor Engine.
 * Runs 100% locally on DOM snapshot or raw HTML (zero uploads).
 */

const KNOWN_ORPHAN_APP_CDNS = [
  { pattern: /cdn\.judge\.me|judge\.me\/widget/i, app: 'Judge.me Reviews (ScriptTag Legacy)' },
  { pattern: /loox\.io\/widget/i, app: 'Loox Photo Reviews' },
  { pattern: /static\.klaviyo\.com/i, app: 'Klaviyo Onsite Tracking' },
  { pattern: /widget\.privy\.com/i, app: 'Privy Popups' },
  { pattern: /staticw2\.yotpo\.com/i, app: 'Yotpo Reviews Legacy Widget' },
  { pattern: /omnisnippet1\.com/i, app: 'Omnisend ScriptTag' },
  { pattern: /cdn\.hextom\.com/i, app: 'Hextom Banner Legacy ScriptTag' },
  { pattern: /pushowl/i, app: 'PushOwl Notification Legacy Tag' },
];

const OVERLAY_WIDGET_RX = /(?:userway\.org|accessibe\.com|acsbapp\.com|equalweb\.com)/i;

export function auditStorefrontSnapshot(snapshot = {}) {
  const url = String(snapshot.url || 'active-tab');
  const images = Array.isArray(snapshot.images) ? snapshot.images : [];
  const controls = Array.isArray(snapshot.controls) ? snapshot.controls : [];
  const clickables = Array.isArray(snapshot.clickables) ? snapshot.clickables : [];
  const scripts = Array.isArray(snapshot.scripts) ? snapshot.scripts : [];
  const headings = Array.isArray(snapshot.headings) ? snapshot.headings : [];
  const hasMain = snapshot.hasMain !== false;

  const wcagFindings = [];
  const scriptFindings = [];

  for (const img of images) {
    if (!img.hasAlt) {
      wcagFindings.push({
        category: 'WCAG_1_1_1',
        severity: 'ERROR',
        target: img.src || '<img>',
        detail: 'Image is missing an alt attribute.',
        fix: 'Add descriptive alt text or alt="" for decorative images.',
      });
    }
  }

  for (const ctrl of controls) {
    if (!ctrl.hasLabel) {
      wcagFindings.push({
        category: 'WCAG_1_3_1',
        severity: 'ERROR',
        target: ctrl.tag + (ctrl.id ? `#${ctrl.id}` : ''),
        detail: `Form ${ctrl.tag} lacks an accessible label (<label>, aria-label, or aria-labelledby).`,
        fix: 'Add visible <label for="..."> or aria-label.',
      });
    }
  }

  for (const el of clickables) {
    if (el.isNonSemantic && (!el.hasRole || !el.hasTabIndex)) {
      wcagFindings.push({
        category: 'WCAG_2_1_1',
        severity: 'ERROR',
        target: `<${el.tag}> ${(el.text || '').slice(0, 32)}`.trim(),
        detail: 'Interactive div/span lacks role="button" and keyboard tabindex="0".',
        fix: 'Switch to native <button> or add role + tabindex + keydown support.',
      });
    }
    if (el.isEmptyAccessibleName) {
      wcagFindings.push({
        category: 'WCAG_4_1_2',
        severity: 'ERROR',
        target: `<${el.tag}>`,
        detail: 'Button or link has empty accessible name (icon-only without aria-label).',
        fix: 'Add descriptive aria-label="..." on icon-only controls.',
      });
    }
  }

  if (!hasMain) {
    wcagFindings.push({
      category: 'WCAG_1_3_1_LANDMARK',
      severity: 'WARN',
      target: '<main>',
      detail: 'Document lacks a <main> landmark region for skip navigation.',
      fix: 'Wrap primary storefront content inside a single <main> landmark.',
    });
  }

  let prevLevel = 0;
  for (const lvl of headings) {
    if (prevLevel > 0 && lvl > prevLevel + 1) {
      wcagFindings.push({
        category: 'WCAG_1_3_1_HEADING',
        severity: 'WARN',
        target: `<h${lvl}>`,
        detail: `Skipped heading hierarchy from <h${prevLevel}> to <h${lvl}>.`,
        fix: 'Keep heading levels sequential (h1 -> h2 -> h3).',
      });
    }
    prevLevel = lvl;
  }

  for (const sc of scripts) {
    const src = String(sc.src || '').trim();
    if (!src) continue;

    if (OVERLAY_WIDGET_RX.test(src)) {
      wcagFindings.push({
        category: 'EAA_OVERLAY_RISK',
        severity: 'ERROR',
        target: src,
        detail: 'Third-party overlay widget detected; does not fix source DOM accessibility.',
        fix: 'Remove overlay widget and patch semantic theme templates.',
      });
    }

    const orphanHit = KNOWN_ORPHAN_APP_CDNS.find((rule) => rule.pattern.test(src));
    if (orphanHit || sc.isShopifyScriptTag) {
      scriptFindings.push({
        category: 'SHOPIFY_SCRIPTTAG_AUDIT',
        severity: sc.inHead && !sc.async && !sc.defer ? 'CRITICAL' : 'HIGH',
        appGuess: orphanHit ? orphanHit.app : 'Third-Party Shopify ScriptTag',
        target: src,
        detail: sc.inHead && !sc.async && !sc.defer
          ? `Render-blocking <head> script without async/defer from ${orphanHit ? orphanHit.app : 'external ScriptTag'}.`
          : `Detected ${orphanHit ? orphanHit.app : 'legacy ScriptTag'} external JS — verify if uninstalled leftover or migrate before Shopify March 2027 ScriptTag deprecation.`,
        fix: 'Audit active Shopify Admin > Theme App Embeds; delete unused ScriptTag resources and migrate active integrations to App Embeds.',
      });
    } else if (sc.inHead && !sc.async && !sc.defer && sc.isExternal) {
      scriptFindings.push({
        category: 'RENDER_BLOCKING_HEAD_JS',
        severity: 'WARN',
        appGuess: 'External <head> script',
        target: src,
        detail: 'Synchronous external <script> in <head> without async/defer delays First Contentful Paint.',
        fix: 'Add defer attribute or move script out of <head>.',
      });
    }
  }

  return {
    url,
    metrics: {
      wcagErrors: wcagFindings.filter((f) => f.severity === 'ERROR').length,
      wcagWarnings: wcagFindings.filter((f) => f.severity === 'WARN').length,
      scriptTagIssues: scriptFindings.length,
      totalScripts: scripts.length,
    },
    wcagFindings,
    scriptFindings,
  };
}

export function auditRawHtmlString(htmlText, url = 'pasted-storefront.html') {
  const html = String(htmlText || '');
  const headMatch = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html);
  const headEndIdx = headMatch ? headMatch.index + headMatch[0].length : 0;

  const images = [];
  let m;
  const imgRx = /<img\b([^>]*)>/gi;
  while ((m = imgRx.exec(html)) !== null) {
    const attrs = m[1] || '';
    const srcM = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs);
    images.push({ src: srcM ? srcM[1] : '<img>', hasAlt: /\balt\s*=/i.test(attrs) });
  }

  const controls = [];
  const labelFor = new Set();
  const lblRx = /<label\b[^>]*\bfor\s*=\s*["']([^"']+)["']/gi;
  while ((m = lblRx.exec(html)) !== null) labelFor.add(m[1]);
  const inRx = /<(input|select|textarea)\b([^>]*)>/gi;
  while ((m = inRx.exec(html)) !== null) {
    const tag = m[1].toLowerCase();
    const attrs = m[2] || '';
    if (tag === 'input' && /\btype\s*=\s*["'](?:hidden|submit|button|reset)["']/i.test(attrs)) continue;
    const idM = /\bid\s*=\s*["']([^"']+)["']/i.exec(attrs);
    const hasLabel = Boolean((idM && labelFor.has(idM[1])) || /\baria-label(?:ledby)?\s*=/i.test(attrs));
    controls.push({ tag, id: idM ? idM[1] : '', hasLabel });
  }

  const clickables = [];
  const divClickRx = /<(div|span)\b([^>]*\bonclick\s*=[^>]*)>/gi;
  while ((m = divClickRx.exec(html)) !== null) {
    const attrs = m[2] || '';
    clickables.push({
      tag: m[1].toLowerCase(),
      isNonSemantic: true,
      hasRole: /\brole\s*=/i.test(attrs),
      hasTabIndex: /\btabindex\s*=/i.test(attrs),
      isEmptyAccessibleName: false,
      text: '',
    });
  }

  const scripts = [];
  const scRx = /<script\b([^>]*)>/gi;
  while ((m = scRx.exec(html)) !== null) {
    const attrs = m[1] || '';
    const srcM = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs);
    if (!srcM) continue;
    const src = srcM[1];
    scripts.push({
      src,
      isExternal: /^https?:\/\//i.test(src) || src.startsWith('//'),
      isShopifyScriptTag: /shopify|scripttags?/i.test(src),
      inHead: m.index < headEndIdx,
      async: /\basync\b/i.test(attrs),
      defer: /\bdefer\b/i.test(attrs),
    });
  }

  const headings = [];
  const hRx = /<h([1-6])\b/gi;
  while ((m = hRx.exec(html)) !== null) headings.push(Number(m[1]));

  return auditStorefrontSnapshot({
    url,
    images,
    controls,
    clickables,
    scripts,
    headings,
    hasMain: /<main\b/i.test(html),
  });
}

export function buildRemediationMarkdown(auditResult) {
  const m = auditResult.metrics;
  const lines = [
    '# Storefront WCAG 2.2 & ScriptTag Audit Report',
    '',
    `- **Target URL**: ${auditResult.url}`,
    `- **WCAG 2.2 Errors**: ${m.wcagErrors} | **Warnings**: ${m.wcagWarnings}`,
    `- **ScriptTag / Render-Blocking Findings**: ${m.scriptTagIssues} (across ${m.totalScripts} script tags)`,
    '',
    '## 1. Shopify March 2027 Orphan ScriptTag & Bloat Findings',
    '',
  ];
  if (auditResult.scriptFindings.length === 0) {
    lines.push('- [x] Zero orphan ScriptTag or render-blocking script issues detected.');
  } else {
    for (const s of auditResult.scriptFindings) {
      lines.push(`- [ ] **[${s.severity}] ${s.appGuess}** — \`${s.target}\``);
      lines.push(`  - Issue: ${s.detail}`);
      lines.push(`  - Fix: ${s.fix}`);
    }
  }
  lines.push('', '## 2. WCAG 2.2 / EAA Storefront DOM Findings', '');
  if (auditResult.wcagFindings.length === 0) {
    lines.push('- [x] Zero WCAG 2.2 source DOM issues detected.');
  } else {
    for (const w of auditResult.wcagFindings) {
      lines.push(`- [ ] **[${w.severity} | ${w.category}]** \`${w.target}\` — ${w.detail}`);
      lines.push(`  - Fix: ${w.fix}`);
    }
  }
  return lines.join('\n') + '\n';
}
