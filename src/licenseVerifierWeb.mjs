/**
 * Cross-runtime WebCrypto Ed25519 Offline License Verifier (Edge MV3 + Node 20+).
 * Production Creem SKUs: SF1 ($29) + BP1 ($149).
 */

export const UNIFIED_ED25519_PUBKEY_HEX = '39b350c83389ab8cc9a63f7b0ee3d6b4aa567987db1246ed3f3309d5846fa27e';
export const ED25519_SPKI_PREFIX_HEX = '302a300506032b6570032100';
export const ACCEPTED_FAMILIES = new Set(['SF1', 'BP1']);

export const SKU_METADATA = {
  SF1: {
    productId: 'prod_6gtRYAOMwmIxH80b8edzJd',
    checkoutUrl: 'https://www.creem.io/product/prod_6gtRYAOMwmIxH80b8edzJd',
    label: 'Storefront WCAG & Orphan ScriptTag Auditor Pro ($29)',
  },
  BP1: {
    productId: 'prod_4IW32tBICwiOF5P6j1QdEG',
    checkoutUrl: 'https://tryouraitools.com/kit/',
    label: 'TryOurAITools All-Access B2B Suite Pass ($149)',
  },
};

function hexToBytes(hex) {
  const clean = String(hex || '').trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlToBytes(input) {
  const norm = String(input || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  const bin = atob(norm + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function verifyOfflineLicenseKeyWeb(
  rawKey,
  { publicKeyHex = UNIFIED_ED25519_PUBKEY_HEX, todayIso = new Date().toISOString().slice(0, 10) } = {}
) {
  const trimmed = String(rawKey || '').trim();
  if (!trimmed) {
    return { valid: false, tier: 'FREE', family: null, reason: 'No license key supplied.' };
  }
  const parts = trimmed.split('.');
  if (parts.length !== 3) {
    return { valid: false, tier: 'FREE', family: null, reason: 'Invalid format (expected SF1.xxx.xxx or BP1.xxx.xxx).' };
  }
  const [family, payloadB64, sigB64] = parts;
  if (!ACCEPTED_FAMILIES.has(family)) {
    return { valid: false, tier: 'FREE', family, reason: `Unsupported license family "${family}" (expected SF1 or BP1).` };
  }

  try {
    const rawPub = hexToBytes(publicKeyHex);
    if (rawPub.length !== 32) {
      throw new Error('Ed25519 public key must be 32 bytes (64 hex chars).');
    }
    const prefix = hexToBytes(ED25519_SPKI_PREFIX_HEX);
    const spki = new Uint8Array(prefix.length + rawPub.length);
    spki.set(prefix, 0);
    spki.set(rawPub, prefix.length);

    const cryptoKey = await globalThis.crypto.subtle.importKey(
      'spki',
      spki,
      { name: 'Ed25519' },
      false,
      ['verify']
    );
    const msg = new TextEncoder().encode(`${family}.${payloadB64}`);
    const sig = base64UrlToBytes(sigB64);
    const ok = await globalThis.crypto.subtle.verify({ name: 'Ed25519' }, cryptoKey, sig, msg);
    if (!ok) {
      return { valid: false, tier: 'FREE', family, reason: 'Ed25519 signature verification failed.' };
    }

    const payloadJson = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const payload = JSON.parse(payloadJson);
    const exp = payload.exp ? String(payload.exp) : 'PERP';
    if (exp !== 'PERP' && exp < todayIso) {
      return { valid: false, tier: 'FREE', family, expiresAt: exp, reason: `License expired on ${exp}.` };
    }

    return {
      valid: true,
      tier: 'PRO',
      family,
      productId: SKU_METADATA[family].productId,
      productLabel: SKU_METADATA[family].label,
      holder: payload.holder || 'Verified Pro Holder',
      licenseId: payload.id || '-',
      expiresAt: exp,
      reason: 'Verified offline via WebCrypto Ed25519.',
    };
  } catch (err) {
    return { valid: false, tier: 'FREE', family, reason: err instanceof Error ? err.message : 'Malformed license key.' };
  }
}
