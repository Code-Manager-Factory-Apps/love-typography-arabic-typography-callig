import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Learn from '../features/learn/Learn.jsx';
import { lessons } from '../features/learn/lessons.ts';
import { ARABIC_LESSONS } from '../features/learn/arabicLessons.ts';
import { ARABIC_SPECIMENS } from '../features/gallery/arabicData.ts';
import { SPECIMENS } from '../features/gallery/data.ts';
import { ARABIC_CALLIGRAPHY_PRESETS } from '../features/studio/presets.ts';
import Profile from '../features/profile/Profile.jsx';
import Studio from '../features/studio/Studio.jsx';
import { download, hasArabic, hitTestCanvas, paint, segmentFreeClusters } from '../features/studio/render.ts';
import { parseHash } from '../main.js';
import { setSide } from './side';
import { loadFont } from './fonts';
import * as entitlements from './entitlements';
import { chooseLevel } from './levels';
import { exportJSON, isComplete, reset, saveBoard } from './storage';

vi.mock('./fonts', async (original) => ({ ...await original(), loadFont: vi.fn() }));

const design = { text: 'Type', font: 'Inter', size: 40, weight: 700, tracking: 0,
  leading: 1.2, casing: 'none', align: 'left', guides: false };
let root, ctx;
const find = (selector) => document.querySelector(selector);
const render = (view) => act(async () => { root.render(view); });

it('keeps the bilingual content and shaping contract complete', () => {
  expect(ARABIC_LESSONS).toHaveLength(10);
  expect(ARABIC_SPECIMENS.length).toBeGreaterThanOrEqual(24);
  expect(SPECIMENS).toHaveLength(60);
  expect(ARABIC_CALLIGRAPHY_PRESETS).toHaveLength(6);
  expect(ARABIC_CALLIGRAPHY_PRESETS.some(({ design }) => design.direction === 'mirror' && design.rtl)).toBe(true);
  expect(hasArabic('لَا')).toBe(true);
  expect(lessons).toHaveLength(9);
  const naskh = ARABIC_LESSONS.find((item) => item.id === 'ar-naskh');
  expect(naskh?.body).toContain('مصحف ابن البوّاب');
  expect(naskh?.body).toContain('ياقوت المستعصمي');
  expect(ARABIC_SPECIMENS.some((item) => item.creditName.includes('موسوعة الخط العربي'))).toBe(false);
});

it('handles malformed hash encoding without throwing', () => {
  expect(parseHash('#learn/%')).toEqual({ route: 'learn', param: undefined });
  expect(parseHash('#studio/%E0%A4%A')).toEqual({ route: 'studio', param: undefined });
  expect(parseHash('#unknown/%')).toEqual({ route: 'home', param: undefined });
  expect(parseHash('#learn/ar-naskh')).toEqual({ route: 'learn', param: 'ar-naskh' });
});

it('preserves unsaved Studio edits when switching language', async () => {
  setSide('en');
  const idA = saveBoard({ ...design, text: 'Saved board A' });
  const idB = saveBoard({ ...design, text: 'Saved board B' });
  await render(<Studio boardId={idA} />);
  const input = find('#studio-text');
  expect(input.value).toBe('Saved board A');

  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
  act(() => {
    setter.call(input, 'Unsaved draft edit');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(find('#studio-text').value).toBe('Unsaved draft edit');

  await act(async () => { setSide('ar'); });
  expect(find('#studio-text').value).toBe('Unsaved draft edit');

  await act(async () => { setSide('en'); });
  expect(find('#studio-text').value).toBe('Unsaved draft edit');

  await render(<Studio boardId={idB} />);
  expect(find('#studio-text').value).toBe('Saved board B');
});

it('supports per-letter Ruqaa placement, marks, lam-alef, and visual-only SVG reflection', async () => {
  const clusters = segmentFreeClusters('بِلَا');
  expect(clusters).toEqual(['بِ\u200D', '\u200Dلَا']);

  const ruqaaClusters = segmentFreeClusters('خط');
  expect(ruqaaClusters).toEqual(['خ\u200D', '\u200Dط']);

  const freeDesign = {
    ...design,
    font: 'Cairo',
    text: 'خط الرقعة',
    size: 56,
    direction: 'free',
    rtl: true,
  };
  const keys = new Set();
  for (let x = 250; x <= 550; x += 4) {
    const hit = hitTestCanvas(freeDesign, x, 130);
    if (hit) keys.add(hit);
  }
  expect(Array.from(keys).some((k) => k.startsWith('char-'))).toBe(true);
  expect(keys.size).toBeGreaterThan(2);

  let capturedSvg = '';
  const origBlob = globalThis.Blob;
  vi.stubGlobal('Blob', class MockBlob {
    constructor(parts, opts) {
      if (opts?.type?.includes('svg')) capturedSvg = parts.join('');
    }
  });
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:svg', revokeObjectURL: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  loadFont.mockResolvedValue({ family: 'typolab-amiri', dataUrl: 'data:font/woff2;base64,AA==' });

  const mirrorDesign = {
    ...design,
    font: 'Amiri',
    text: 'لَا غَالِبَ',
    size: 54,
    direction: 'mirror',
    mirror: true,
    rtl: true,
  };
  await download(mirrorDesign, 'svg');
  vi.stubGlobal('Blob', origBlob);

  expect(capturedSvg).toContain('direction="rtl"');
  expect(capturedSvg).toContain('لَا غَالِبَ');
  expect(capturedSvg).toContain('scale(-1, 1)');
});

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('localStorage', { setItem: vi.fn(), getItem: vi.fn() });
  reset();
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(find('#root'));
  loadFont.mockResolvedValue({ family: 'typolab-test' });
  ctx = { measureText: text => ({ width: text.length }), fillText: vi.fn() };
  for (const name of ['save','restore','beginPath','rect','clip','setTransform','fillRect']) ctx[name] = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
});
afterEach(() => {
  act(() => root.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('keeps drill feedback out of the quiz and links to the correct level', async () => {
  await render(<Learn id="hierarchy" />);
  expect(document.querySelectorAll('.drill-pair > span')).toHaveLength(6);
  expect(find('.lesson-back').hash).toBe('#learn/intermediate');
  const drill = lessons.find(item => item.id === 'hierarchy').drill;
  act(() => document.querySelectorAll('.drill-option')[drill.answer].click());
  act(() => find('.lesson-card .btn').click());
  expect(find('#quiz-title')).toBeTruthy();
  expect(find('.lesson-feedback')).toBeNull();
  await render(<Learn id="intermediate" />);
  expect(find('a[href="#learn/hierarchy"]')).toBeTruthy();
});

it('gates expert selection and direct routes', async () => {
  vi.spyOn(entitlements, 'checkEntitlement').mockReturnValue(false);
  expect(chooseLevel('Expert', vi.fn())).toBe(false);
  await render(<Learn id="grids" />);
  expect(find('#drill-title')).toBeNull();
});

it('requires both scores for completion', () => {
  expect([{ drill: 0, quiz: 100 }, { drill: 50, quiz: 0 }, { drill: 50, quiz: 50 }].filter(isComplete)).toHaveLength(1);
});

it('uses the loaded family in saved previews and glyphs and caps insertion', async () => {
  const id = saveBoard({ ...design, text: 'x'.repeat(10000) });
  await render(<Profile />);
  expect(find('.profile-board-sample').style.fontFamily).toBe('typolab-test');
  await render(<Studio boardId={id} />);
  act(() => find('.studio-control-tabs button:last-child').click());
  expect(find('.studio-glyph-grid').style.fontFamily).toBe('typolab-test');
  act(() => find('.studio-glyph-grid button').click());
  expect(find('#studio-text').value.length).toBe(10000);
  expect(find('.studio-feedback').textContent).toContain('10,000');
});

it('keeps the file picker available on the glyph tab', async () => {
  const id = saveBoard({ ...design, font: 'local-missing' });
  await render(<Studio boardId={id} />);
  act(() => find('.studio-control-tabs button:last-child').click());
  const click = vi.spyOn(find('.studio-upload input'), 'click');
  act(() => find('.studio-missing-font button').click());
  expect(click).toHaveBeenCalled();
});

it('draws text even if the font request fails', async () => {
  loadFont.mockRejectedValueOnce(new Error('offline'));
  await paint(document.createElement('canvas'), design);
  expect(ctx.fillText).toHaveBeenCalled();
  expect(ctx.font).toContain('Arial');
});

it('keeps the backup URL live during the attached download click', () => {
  vi.useFakeTimers();
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:test', revokeObjectURL: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
    expect(this.isConnected).toBe(true);
  });
  exportJSON();
  expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  vi.runAllTimers();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
});
