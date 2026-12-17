import { auditStorefrontSnapshot, buildRemediationMarkdown } from './auditCore.mjs';
import { verifyOfflineLicenseKeyWeb } from './licenseVerifierWeb.mjs';

const STORAGE_LICENSE_KEY = 'sf_offline_license_key';
let lastAudit = null;
let currentLicense = { valid: false, tier: 'FREE', family: null };

function collectTabSnapshotInPage() {
  const images = Array.from(document.querySelectorAll('img')).map((el) => ({
    src: el.getAttribute('src') || '<img>',
    hasAlt: el.hasAttribute('alt'),
  }));
  const controls = Array.from(document.querySelectorAll('input, select, textarea')).filter((el) => {
    const t = (el.getAttribute('type') || '').toLowerCase();
    return !(el.tagName === 'INPUT' && ['hidden', 'submit', 'button', 'reset'].includes(t));
  }).map((el) => {
    const id = el.getAttribute('id') || '';
    const hasFor = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
    const hasParentLabel = Boolean(el.closest('label'));
    const hasAria = el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby');
    return { tag: el.tagName.toLowerCase(), id, hasLabel: hasFor || hasParentLabel || hasAria };
  });
  const clickables = Array.from(document.querySelectorAll('div[onclick], span[onclick], button, a')).map((el) => {
    const tag = el.tagName.toLowerCase();
    const isNonSemantic = tag === 'div' || tag === 'span';
    const text = (el.textContent || '').trim();
    const aria = el.getAttribute('aria-label') || '';
    const imgAlt = el.querySelector('img[alt]')?.getAttribute('alt') || '';
    return {
      tag,
      text,
      isNonSemantic,
      hasRole: el.hasAttribute('role'),
      hasTabIndex: el.hasAttribute('tabindex'),
      isEmptyAccessibleName: !isNonSemantic && !text && !aria && !imgAlt,
    };
  });
  const scripts = Array.from(document.querySelectorAll('script[src]')).map((el) => {
    const src = el.getAttribute('src') || '';
    return {
      src,
      isExternal: /^https?:\/\//i.test(src) || src.startsWith('//'),
      isShopifyScriptTag: /shopify|scripttags?/i.test(src),
      inHead: Boolean(el.closest('head')),
      async: el.hasAttribute('async'),
      defer: el.hasAttribute('defer'),
    };
  });
  const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((el) => Number(el.tagName[1]));
  return {
    url: location.href,
    images,
    controls,
    clickables,
    scripts,
    headings,
    hasMain: Boolean(document.querySelector('main, [role="main"]')),
  };
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderAudit(audit) {
  lastAudit = audit;
  const kpiEl = document.getElementById('kpis');
  const listEl = document.getElementById('findingsList');
  if (!audit) return;

  kpiEl.innerHTML =
    `<div class="kpi"><div>WCAG Errors</div><div class="v" style="color:${audit.metrics.wcagErrors ? '#f87171' : '#34d399'}">${audit.metrics.wcagErrors}</div></div>` +
    `<div class="kpi"><div>ScriptTag Bloat</div><div class="v" style="color:${audit.metrics.scriptTagIssues ? '#fbbf24' : '#34d399'}">${audit.metrics.scriptTagIssues}</div></div>` +
    `<div class="kpi"><div>Total Scripts</div><div class="v">${audit.metrics.totalScripts}</div></div>`;

  const combined = [...audit.scriptFindings, ...audit.wcagFindings];
  listEl.innerHTML = combined.length === 0
    ? '<div style="color:#34d399;font-weight:700;">PASS: Zero WCAG 2.2 or orphan ScriptTag findings on this page.</div>'
    : combined.slice(0, 40).map((f) =>
        `<div class="item"><strong>[${escapeHtml(f.severity)}] ${escapeHtml(f.category || f.appGuess)}</strong><br>` +
        `<code>${escapeHtml(f.target)}</code><br><span style="color:#93a7c8">${escapeHtml(f.detail)}</span></div>`
      ).join('');
}

async function refreshLicense() {
  const stored = await chrome.storage.local.get(STORAGE_LICENSE_KEY);
  currentLicense = await verifyOfflineLicenseKeyWeb(stored[STORAGE_LICENSE_KEY] || '');
  const badge = document.getElementById('tierBadge');
  const statusEl = document.getElementById('licenseStatus');
  if (currentLicense.valid) {
    badge.textContent = `PRO (${currentLicense.family})`;
    statusEl.textContent = `Unlocked ${currentLicense.productLabel} for ${currentLicense.holder}.`;
  } else {
    badge.textContent = 'FREE';
    statusEl.textContent = 'Free single-page DOM check active. Pro ($29 SF1 / $149 BP1) unlocks full Markdown/JSON export. Static engineering helper only.';
  }
}

document.getElementById('auditTabBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  const injected = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: collectTabSnapshotInPage,
  });
  const snapshot = injected?.[0]?.result;
  if (snapshot) renderAudit(auditStorefrontSnapshot(snapshot));
});

document.getElementById('activateBtn').addEventListener('click', async () => {
  const key = document.getElementById('licenseInput').value.trim();
  const verified = await verifyOfflineLicenseKeyWeb(key);
  if (!verified.valid) {
    document.getElementById('licenseStatus').textContent = `Invalid license key (${verified.reason}).`;
    return;
  }
  await chrome.storage.local.set({ [STORAGE_LICENSE_KEY]: key });
  await refreshLicense();
});

document.getElementById('exportMdBtn').addEventListener('click', () => {
  if (!currentLicense.valid) {
    document.getElementById('licenseStatus').textContent = 'Export requires an active SF1 ($29) or BP1 ($149) license key.';
    return;
  }
  if (!lastAudit) {
    document.getElementById('licenseStatus').textContent = 'Run "Audit Active Tab DOM" first before exporting.';
    return;
  }
  const md = buildRemediationMarkdown(lastAudit);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8;' }));
  a.download = 'STOREFRONT_WCAG_SCRIPTTAG_REPORT.md';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
});

const sideBtn = document.getElementById('openSideBtn');
if (sideBtn) {
  sideBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.windowId && chrome.sidePanel?.open) {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    }
  });
}

refreshLicense();
