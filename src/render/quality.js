// Graphics levels, chosen automatically (phone → low, software GPU → low), overridable by ?quality= or the settings.

import { BRAND } from '../brand.js';

const KEY = `${BRAND.storage}.quality`;
export const TIERS = ['low', 'medium', 'high'];
/** scatter: density of decoration; detail: fine shading and additional effects
 *  finish: parts of finish.js; shade 1 full size, 0.5 half the size */
export const PRESETS = {
  low: { tier: 'low', maxPixelRatio: 1.25, antialias: false, shadows: false, shadowMapSize: 1024, scatter: 0.3, detail: false, finish: null },
  medium: { tier: 'medium', maxPixelRatio: 1.5, antialias: true, shadows: true, shadowMapSize: 2048, scatter: 0.65, detail: true, finish: { shade: 0.5, around: 1, glow: 1, tone: 1 } },
  high: { tier: 'high', maxPixelRatio: 2, antialias: true, shadows: true, shadowMapSize: 4096, scatter: 1, detail: true, finish: { shade: 1, around: 1, glow: 1, tone: 1 } },
};

export function gpuName() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'), ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch { return ''; }
}

export function storedTier() { try { const t = localStorage.getItem(KEY); return TIERS.includes(t) ? t : null; } catch { return null; } }
/** @param {string|null} tier null: automatic */
export function storeTier(tier) { try { if (tier) localStorage.setItem(KEY, tier); else localStorage.removeItem(KEY); } catch { /* private mode */ } }

export function pickQuality(params = new URLSearchParams(location.search)) {
  const wish = params.get('quality') ?? storedTier();
  if (TIERS.includes(wish)) return { ...PRESETS[wish] };
  if (/swiftshader|llvmpipe|softpipe|software/i.test(gpuName())) return { ...PRESETS.low };
  return { ...PRESETS[matchMedia('(pointer: coarse)').matches ? 'low' : 'high'] };
}
