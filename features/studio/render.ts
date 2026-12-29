import { fonts, isArabicFont, loadFont } from '../../shared/fonts';
import type { DirectionMode } from '../../shared/side';
import type { Design } from '../../shared/storage';

const SHEET_WIDTH = 800;
const SHEET_HEIGHT = 500;
const INSET = 40;
const CONTENT_WIDTH = SHEET_WIDTH - INSET * 2;
const CONTENT_HEIGHT = SHEET_HEIGHT - INSET * 2;

const PAPER = '#f6f5ef';
const INK = '#151513';
const ACCENT = '#ff5325';
const RULE = '#c9c8c0';

const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const ARABIC_LETTER_RE = /[\u0621-\u064A\u066E-\u066F\u0671-\u06D3]/;
const COMBINING_MARK_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0300-\u036F\uFE00-\uFE0F]/;
const ARABIC_ALEF_RE = /^[\u0622\u0623\u0625\u0627\u0671]/;
const ARABIC_RIGHT_JOIN_ONLY = new Set(['ا', 'أ', 'إ', 'آ', 'ٱ', 'د', 'ذ', 'ر', 'ز', 'و', 'ؤ', 'ة']);
const ARABIC_NON_JOINING = new Set(['ء']);

export function hasArabic(text: string): boolean {
  return ARABIC_RE.test(text);
}

function baseCharsOf(cluster: string): string[] {
  return Array.from(cluster).filter((ch) => !COMBINING_MARK_RE.test(ch));
}

function canJoinRight(cluster: string): boolean {
  const bases = baseCharsOf(cluster);
  const first = bases[0];
  if (!first) return false;
  if (first === '\u0640') return true;
  return ARABIC_LETTER_RE.test(first) && !ARABIC_NON_JOINING.has(first);
}

function canJoinLeft(cluster: string): boolean {
  const bases = baseCharsOf(cluster);
  const last = bases[bases.length - 1];
  if (!last) return false;
  if (last === '\u0640') return true;
  return ARABIC_LETTER_RE.test(last) && !ARABIC_NON_JOINING.has(last) && !ARABIC_RIGHT_JOIN_ONLY.has(last);
}

export function segmentFreeClusters(word: string): string[] {
  const codePoints = Array.from(word);
  const rawClusters: string[] = [];

  for (const ch of codePoints) {
    if (COMBINING_MARK_RE.test(ch) && rawClusters.length > 0) {
      rawClusters[rawClusters.length - 1] += ch;
    } else {
      rawClusters.push(ch);
    }
  }

  // Keep Lam-Alef ligatures (لا، لأ، لإ، لآ with any diacritics) as a single draggable unit.
  const merged: string[] = [];
  for (let i = 0; i < rawClusters.length; i += 1) {
    const cur = rawClusters[i];
    const next = rawClusters[i + 1];
    if (cur[0] === '\u0644' && next && ARABIC_ALEF_RE.test(next)) {
      merged.push(cur + next);
      i += 1;
    } else {
      merged.push(cur);
    }
  }

  if (!hasArabic(word)) {
    return merged;
  }

  return merged.map((cluster, i) => {
    const joinPrev = i > 0 && canJoinLeft(merged[i - 1]) && canJoinRight(cluster);
    const joinNext = i < merged.length - 1 && canJoinLeft(cluster) && canJoinRight(merged[i + 1]);
    return `${joinPrev ? '\u200D' : ''}${cluster}${joinNext ? '\u200D' : ''}`;
  });
}

type MeasuredLine = {
  text: string;
  width: number;
  x: number;
  y: number;
};

type SheetLayout = {
  lines: MeasuredLine[];
  ascent: number;
  descent: number;
  xHeight: number;
  overflow: boolean;
};

type PositionedItem = {
  key: string;
  text: string;
  x: number;
  y: number;
  width: number;
  rotation: number;
  anchor: 'left' | 'center' | 'right';
  isArabic: boolean;
};

const paintTokens = new WeakMap<HTMLCanvasElement, number>();

function validateDesignBounds(d: Design): void {
  if (typeof d.text !== 'string' || d.text.length > 10_000) {
    throw new RangeError('Design text must be 10,000 characters or fewer.');
  }
  if (!Number.isFinite(d.size) || d.size < 12 || d.size > 180) {
    throw new RangeError('Type size must be between 12 and 180 px.');
  }
  if (!Number.isFinite(d.tracking) || d.tracking < -4 || d.tracking > 24) {
    throw new RangeError('Tracking must be between -4 and 24 px.');
  }
  if (!Number.isFinite(d.leading) || d.leading < 0.8 || d.leading > 2) {
    throw new RangeError('Leading must be between 0.8 and 2.');
  }
  if (!Number.isFinite(d.weight) || d.weight < 100 || d.weight > 900) {
    throw new RangeError('Font weight must be between 100 and 900.');
  }
}

function getResolvedWeight(fontId: string, requestedWeight: number): number {
  const entry = fonts.find((f) => f.id === fontId);
  if (!entry || entry.weights.length === 0) return requestedWeight;
  if (entry.weights.includes(requestedWeight)) return requestedWeight;
  let best = entry.weights[0];
  let bestDiff = Math.abs(best - requestedWeight);
  for (const w of entry.weights) {
    const diff = Math.abs(w - requestedWeight);
    if (diff < bestDiff) {
      best = w;
      bestDiff = diff;
    }
  }
  return best;
}

function applyCasing(text: string, casing: Design['casing']): string {
  if (casing === 'uppercase') return text.toUpperCase();
  if (casing === 'lowercase') return text.toLowerCase();
  return text;
}

function isRtlDesign(d: Design, text: string): boolean {
  return Boolean(d.rtl) || hasArabic(text) || isArabicFont(d.font);
}

function measureTrackedWidth(
  ctx: CanvasRenderingContext2D | null,
  text: string,
  tracking: number,
  fontSize: number,
): number {
  if (!text) return 0;
  const arabic = hasArabic(text);
  if (!ctx) {
    const base = Array.from(text).length * fontSize * 0.55;
    return arabic ? base : base + Math.max(0, Array.from(text).length - 1) * tracking;
  }
  const baseWidth = ctx.measureText(text).width;
  if (arabic) {
    // Never add per-character tracking to Arabic text; it breaks connected shaping.
    return baseWidth;
  }
  const chars = Array.from(text);
  return baseWidth + Math.max(0, chars.length - 1) * tracking;
}

function breakLongWord(
  ctx: CanvasRenderingContext2D | null,
  word: string,
  tracking: number,
  maxWidth: number,
  fontSize: number,
): string[] {
  if (hasArabic(word)) {
    // Preserve Arabic words intact so contextual shaping is never broken mid-word.
    return [word];
  }
  const chars = Array.from(word);
  const parts: string[] = [];
  let current = '';

  for (const ch of chars) {
    const candidate = current + ch;
    if (current.length > 0 && measureTrackedWidth(ctx, candidate, tracking, fontSize) > maxWidth) {
      parts.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }

  if (current) {
    parts.push(current);
  }
  return parts;
}

function wrapLines(
  ctx: CanvasRenderingContext2D | null,
  text: string,
  tracking: number,
  maxWidth: number,
  fontSize: number,
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }

    const words = para.split(' ');
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureTrackedWidth(ctx, candidate, tracking, fontSize) <= maxWidth) {
        current = candidate;
        continue;
      }

      if (current) {
        lines.push(current);
        current = '';
      }

      if (measureTrackedWidth(ctx, word, tracking, fontSize) <= maxWidth) {
        current = word;
      } else {
        const broken = breakLongWord(ctx, word, tracking, maxWidth, fontSize);
        for (let i = 0; i < broken.length - 1; i += 1) {
          lines.push(broken[i]);
        }
        current = broken[broken.length - 1] ?? '';
      }
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines;
}

function getFontMetrics(ctx: CanvasRenderingContext2D | null, size: number) {
  if (!ctx) {
    return {
      ascent: size * 0.72,
      descent: size * 0.22,
      xHeight: size * 0.52,
    };
  }
  const sampleMetrics = ctx.measureText('Hg');
  const xMetrics = ctx.measureText('x');
  const ascent = sampleMetrics.actualBoundingBoxAscent > 0
    ? sampleMetrics.actualBoundingBoxAscent
    : size * 0.72;
  const descent = sampleMetrics.actualBoundingBoxDescent > 0
    ? sampleMetrics.actualBoundingBoxDescent
    : size * 0.22;
  const xHeight = xMetrics.actualBoundingBoxAscent > 0
    ? xMetrics.actualBoundingBoxAscent
    : size * 0.52;
  return { ascent, descent, xHeight };
}

function layoutSheet(
  ctx: CanvasRenderingContext2D | null,
  d: Design,
  family: string,
  resolvedWeight: number,
): SheetLayout {
  if (ctx) {
    ctx.font = `${resolvedWeight} ${d.size}px "${family}"`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  }

  const transformed = applyCasing(d.text, d.casing);
  const rawLines = wrapLines(ctx, transformed, d.tracking, CONTENT_WIDTH, d.size);
  const { ascent, descent, xHeight } = getFontMetrics(ctx, d.size);

  const lineHeight = d.size * d.leading;
  const firstBaselineY = INSET + ascent;

  const lines: MeasuredLine[] = rawLines.map((lineText, index) => {
    const width = measureTrackedWidth(ctx, lineText, d.tracking, d.size);
    let x = INSET;
    if (d.align === 'center') {
      x = INSET + (CONTENT_WIDTH - width) / 2;
    } else if (d.align === 'right') {
      x = INSET + CONTENT_WIDTH - width;
    }
    const y = firstBaselineY + index * lineHeight;
    return { text: lineText, width, x, y };
  });

  const lastLine = lines[lines.length - 1];
  const verticalOverflow = Boolean(lastLine && lastLine.y + descent > SHEET_HEIGHT - INSET + 0.5);
  const horizontalOverflow = lines.some((line) => line.width > CONTENT_WIDTH + 0.5);

  return {
    lines,
    ascent,
    descent,
    xHeight,
    overflow: verticalOverflow || horizontalOverflow,
  };
}

function getDirectionMode(d: Design): DirectionMode {
  if (d.direction) return d.direction;
  if (d.mirror) return 'mirror';
  return 'straight';
}

function computeComposedItems(
  ctx: CanvasRenderingContext2D | null,
  d: Design,
  layout: SheetLayout,
): PositionedItem[] {
  const mode = getDirectionMode(d);
  const rtl = isRtlDesign(d, d.text);
  const offsets = d.offsets ?? {};
  const blockOffset = offsets.block ?? { x: 0, y: 0 };
  const transformed = applyCasing(d.text, d.casing);
  const angleDeg = d.angle ?? (mode === 'diagonal' ? -14 : mode === 'radial' ? -18 : 0);
  const angleRad = (angleDeg * Math.PI) / 180;

  if (mode === 'straight' || mode === 'mirror') {
    const isMirror = mode === 'mirror' || Boolean(d.mirror);
    return layout.lines
      .filter((line) => line.text.length > 0)
      .map((line, idx) => {
        let baseX = line.x;
        if (isMirror && d.align === 'center' && line.width <= CONTENT_WIDTH / 2 - 14) {
          baseX = rtl
            ? SHEET_WIDTH / 2 + 14
            : SHEET_WIDTH / 2 - 14 - line.width;
        }
        return {
          key: `line-${idx}`,
          text: line.text,
          x: baseX + blockOffset.x,
          y: line.y + blockOffset.y,
          width: line.width,
          rotation: 0,
          anchor: 'left' as const,
          isArabic: hasArabic(line.text) || rtl,
        };
      });
  }

  if (mode === 'vertical') {
    const rawLines = transformed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const itemsList = rawLines.length > 0 ? rawLines : [''];
    const lineHeight = d.size * d.leading;
    const totalH = itemsList.length * lineHeight;
    const startY = Math.max(INSET + layout.ascent, (SHEET_HEIGHT - totalH) / 2 + layout.ascent);
    return itemsList.map((lineText, idx) => {
      const w = measureTrackedWidth(ctx, lineText, d.tracking, d.size);
      const itemOffset = offsets[`line-${idx}`] ?? blockOffset;
      return {
        key: `line-${idx}`,
        text: lineText,
        x: SHEET_WIDTH / 2 + itemOffset.x,
        y: startY + idx * lineHeight + itemOffset.y,
        width: w,
        rotation: angleRad,
        anchor: 'center' as const,
        isArabic: hasArabic(lineText) || rtl,
      };
    });
  }

  if (mode === 'diagonal') {
    const rawLines = layout.lines.filter((l) => l.text.length > 0);
    const lineHeight = d.size * d.leading;
    const stepX = rtl ? -28 : 28;
    const startY = INSET + layout.ascent + 32;
    return rawLines.map((line, idx) => {
      const itemOffset = offsets[`line-${idx}`] ?? blockOffset;
      const baseX = rtl
        ? INSET + CONTENT_WIDTH - line.width / 2 - idx * Math.abs(stepX)
        : INSET + line.width / 2 + idx * stepX;
      return {
        key: `line-${idx}`,
        text: line.text,
        x: baseX + itemOffset.x,
        y: startY + idx * lineHeight + itemOffset.y,
        width: line.width,
        rotation: angleRad,
        anchor: 'center' as const,
        isArabic: hasArabic(line.text) || rtl,
      };
    });
  }

  if (mode === 'radial') {
    const words = transformed.replace(/\r?\n/g, ' ').split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const widths = words.map((w) => measureTrackedWidth(ctx, w, d.tracking, d.size));
    const totalW = widths.reduce((sum, w) => sum + w, 0) + Math.max(0, words.length - 1) * (d.size * 0.35);
    const radius = 250;
    const centerX = SHEET_WIDTH / 2 + blockOffset.x;
    const centerY = SHEET_HEIGHT * 0.86 + blockOffset.y;
    const arcSpan = Math.min(Math.PI * 0.85, Math.max(0.45, totalW / radius));
    const baseAngle = -Math.PI / 2 + angleRad * 0.5;

    const items: PositionedItem[] = [];
    let cursor = 0;
    for (let i = 0; i < words.length; i += 1) {
      const word = words[i];
      const w = widths[i];
      const midFrac = totalW > 0 ? (cursor + w / 2) / totalW : 0.5;
      // For RTL, place the first word on the right side of the arc and progress leftward.
      const frac = rtl ? 1 - midFrac : midFrac;
      const theta = baseAngle + (frac - 0.5) * arcSpan;
      const x = centerX + radius * Math.cos(theta);
      const y = centerY + radius * Math.sin(theta);
      items.push({
        key: `word-${i}`,
        text: word,
        x,
        y,
        width: w,
        rotation: theta + Math.PI / 2,
        anchor: 'center',
        isArabic: hasArabic(word) || rtl,
      });
      cursor += w + d.size * 0.35;
    }
    return items;
  }

  // mode === 'free': per-letter draggable clusters (preserving Arabic joining, marks & lam-alef)
  const lines = transformed.split(/\r?\n/);
  const items: PositionedItem[] = [];
  const lineHeight = d.size * d.leading;
  const perLetter = transformed.length <= 200;
  let globalIdx = 0;
  let wordGlobalIdx = 0;

  for (let li = 0; li < lines.length; li += 1) {
    const words = lines[li].split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    const wordGap = d.size * 0.32;
    const baseY = INSET + layout.ascent + 40 + li * (lineHeight * 1.1);

    if (!perLetter) {
      const widths = words.map((w) => measureTrackedWidth(ctx, w, d.tracking, d.size));
      const rowWidth = widths.reduce((sum, w) => sum + w, 0) + Math.max(0, words.length - 1) * wordGap;
      let cursor = rtl ? (SHEET_WIDTH + rowWidth) / 2 : (SHEET_WIDTH - rowWidth) / 2;

      for (let wi = 0; wi < words.length; wi += 1) {
        const word = words[wi];
        const w = widths[wi];
        const key = `word-${globalIdx}`;
        const offset = offsets[key] ?? { x: 0, y: 0 };
        const centerX = rtl ? cursor - w / 2 : cursor + w / 2;
        const staggerY = wordGlobalIdx % 2 === 0 ? -6 : 6;
        items.push({
          key,
          text: word,
          x: centerX + offset.x,
          y: baseY + staggerY + offset.y,
          width: w,
          rotation: angleRad,
          anchor: 'center',
          isArabic: hasArabic(word) || rtl,
        });
        cursor = rtl ? cursor - w - wordGap : cursor + w + wordGap;
        globalIdx += 1;
        wordGlobalIdx += 1;
      }
      continue;
    }

    const wordClusters = words.map((word) => {
      const clusters = segmentFreeClusters(word);
      const clusterWidths = clusters.map((c) => Math.max(4, measureTrackedWidth(ctx, c, 0, d.size)));
      const width = clusterWidths.reduce((sum, cw) => sum + cw, 0);
      return { word, clusters, clusterWidths, width };
    });

    const rowWidth = wordClusters.reduce((sum, wc) => sum + wc.width, 0)
      + Math.max(0, wordClusters.length - 1) * wordGap;
    let cursor = rtl ? (SHEET_WIDTH + rowWidth) / 2 : (SHEET_WIDTH - rowWidth) / 2;

    for (let wi = 0; wi < wordClusters.length; wi += 1) {
      const wc = wordClusters[wi];
      const staggerY = wordGlobalIdx % 2 === 0 ? -6 : 6;
      const wordIsArabic = hasArabic(wc.word) || rtl;

      for (let ci = 0; ci < wc.clusters.length; ci += 1) {
        const cluster = wc.clusters[ci];
        const cw = wc.clusterWidths[ci];
        const key = `char-${globalIdx}`;
        const offset = offsets[key] ?? { x: 0, y: 0 };
        const centerX = rtl ? cursor - cw / 2 : cursor + cw / 2;
        items.push({
          key,
          text: cluster,
          x: centerX + offset.x,
          y: baseY + staggerY + offset.y,
          width: cw,
          rotation: angleRad,
          anchor: 'center',
          isArabic: wordIsArabic,
        });
        cursor = rtl ? cursor - cw : cursor + cw;
        globalIdx += 1;
      }

      cursor = rtl ? cursor - wordGap : cursor + wordGap;
      wordGlobalIdx += 1;
    }
  }

  return items;
}

function drawGuides(
  ctx: CanvasRenderingContext2D,
  d: Design,
  layout: SheetLayout,
): void {
  if (!ctx.strokeRect || !ctx.beginPath || !ctx.moveTo || !ctx.lineTo || !ctx.stroke) return;
  ctx.save();
  ctx.lineWidth = 1;

  ctx.strokeStyle = RULE;
  ctx.strokeRect(INSET + 0.5, INSET + 0.5, CONTENT_WIDTH - 1, CONTENT_HEIGHT - 1);

  const mode = getDirectionMode(d);
  if (mode === 'mirror' || d.mirror) {
    ctx.save();
    if (ctx.setLineDash) ctx.setLineDash([6, 4]);
    ctx.strokeStyle = ACCENT;
    ctx.beginPath();
    ctx.moveTo(SHEET_WIDTH / 2 + 0.5, INSET);
    ctx.lineTo(SHEET_WIDTH / 2 + 0.5, SHEET_HEIGHT - INSET);
    ctx.stroke();
    ctx.restore();
  }

  const alignX = d.align === 'center'
    ? SHEET_WIDTH / 2
    : d.align === 'right'
      ? SHEET_WIDTH - INSET
      : INSET;
  ctx.strokeStyle = 'rgba(255, 83, 37, 0.35)';
  ctx.beginPath();
  ctx.moveTo(alignX + 0.5, INSET);
  ctx.lineTo(alignX + 0.5, SHEET_HEIGHT - INSET);
  ctx.stroke();

  const guideLines = layout.lines.length > 0
    ? layout.lines
    : [{ text: '', width: 0, x: alignX, y: INSET + layout.ascent }];

  for (const line of guideLines) {
    if (line.y - layout.ascent > SHEET_HEIGHT - INSET) break;

    ctx.strokeStyle = RULE;
    ctx.beginPath();
    ctx.moveTo(INSET, line.y - layout.ascent);
    ctx.lineTo(SHEET_WIDTH - INSET, line.y - layout.ascent);
    ctx.moveTo(INSET, line.y + layout.descent);
    ctx.lineTo(SHEET_WIDTH - INSET, line.y + layout.descent);
    ctx.stroke();

    ctx.save();
    if (ctx.setLineDash) ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255, 83, 37, 0.55)';
    ctx.beginPath();
    ctx.moveTo(INSET, line.y - layout.xHeight);
    ctx.lineTo(SHEET_WIDTH - INSET, line.y - layout.xHeight);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = ACCENT;
    ctx.beginPath();
    ctx.moveTo(INSET, line.y);
    ctx.lineTo(SHEET_WIDTH - INSET, line.y);
    ctx.stroke();

    ctx.fillStyle = ACCENT;
    ctx.fillRect(line.x - 2, line.y - 2, 4, 4);
  }

  ctx.restore();
}

function drawItemList(
  ctx: CanvasRenderingContext2D,
  d: Design,
  items: PositionedItem[],
): void {
  for (const item of items) {
    if (!item.text) continue;
    const needsTransform = item.rotation !== 0;
    if (needsTransform && ctx.translate && ctx.rotate) {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.rotation);
    }

    const drawX = needsTransform ? 0 : item.x;
    const drawY = needsTransform ? 0 : item.y;

    if ('direction' in ctx) {
      (ctx as CanvasRenderingContext2D & { direction: string }).direction = item.isArabic ? 'rtl' : 'ltr';
    }
    ctx.textAlign = item.anchor;

    if (item.isArabic || d.tracking === 0) {
      ctx.fillText(item.text, drawX, drawY);
    } else {
      let cx = item.anchor === 'center' ? drawX - item.width / 2 : drawX;
      ctx.textAlign = 'left';
      for (const ch of Array.from(item.text)) {
        ctx.fillText(ch, cx, drawY);
        cx += ctx.measureText(ch).width + d.tracking;
      }
    }

    if (needsTransform && ctx.translate && ctx.rotate) {
      ctx.restore();
    }
  }
}

function drawTextItems(
  ctx: CanvasRenderingContext2D,
  d: Design,
  family: string,
  resolvedWeight: number,
  items: PositionedItem[],
): void {
  const mode = getDirectionMode(d);
  const angleDeg = d.angle ?? 0;
  const isStraightDefault = mode === 'straight' && angleDeg === 0 && !d.mirror;

  ctx.save();
  ctx.beginPath();
  ctx.rect(INSET, INSET, CONTENT_WIDTH, CONTENT_HEIGHT);
  ctx.clip();

  ctx.font = `${resolvedWeight} ${d.size}px "${family}"`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;

  const renderPass = () => {
    if (mode === 'straight' && angleDeg !== 0 && ctx.translate && ctx.rotate) {
      ctx.save();
      ctx.translate(SHEET_WIDTH / 2, SHEET_HEIGHT / 2);
      ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.translate(-SHEET_WIDTH / 2, -SHEET_HEIGHT / 2);
      drawItemList(ctx, d, items);
      ctx.restore();
    } else if (isStraightDefault) {
      drawItemList(ctx, d, items);
    } else {
      drawItemList(ctx, d, items);
    }
  };

  renderPass();

  // Visual-only horizontal mirror reflection when mirror mode or mirror flag is active.
  if ((mode === 'mirror' || d.mirror) && ctx.translate && ctx.scale) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.translate(SHEET_WIDTH, 0);
    ctx.scale(-1, 1);
    renderPass();
    ctx.restore();
  }

  ctx.restore();
}

function renderToCanvas(
  canvas: HTMLCanvasElement,
  d: Design,
  family: string,
  resolvedWeight: number,
  scale: number,
  includeGuides: boolean,
): { layout: SheetLayout; items: PositionedItem[] } {
  const targetWidth = Math.round(SHEET_WIDTH * scale);
  const targetHeight = Math.round(SHEET_HEIGHT * scale);
  if (canvas.width !== targetWidth) canvas.width = targetWidth;
  if (canvas.height !== targetHeight) canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context.');
  }

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, SHEET_WIDTH, SHEET_HEIGHT);

  const layout = layoutSheet(ctx, d, family, resolvedWeight);
  const items = computeComposedItems(ctx, d, layout);
  if (includeGuides) {
    drawGuides(ctx, d, layout);
  }
  drawTextItems(ctx, d, family, resolvedWeight, items);

  return { layout, items };
}

export function hitTestCanvas(d: Design, x: number, y: number): string | null {
  let ctx: CanvasRenderingContext2D | null = null;
  if (typeof document !== 'undefined') {
    const probe = document.createElement('canvas');
    ctx = probe.getContext('2d');
  }
  const resolvedWeight = getResolvedWeight(d.font, d.weight);
  const layout = layoutSheet(ctx, d, d.font, resolvedWeight);
  const items = computeComposedItems(ctx, d, layout);
  const mode = getDirectionMode(d);

  const padX = mode === 'free' ? 6 : 16;
  const padY = 12;
  let bestKey: string | null = null;
  let bestDist = Infinity;

  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    const minX = item.anchor === 'center' ? item.x - item.width / 2 - padX : item.x - padX;
    const maxX = item.anchor === 'center' ? item.x + item.width / 2 + padX : item.x + item.width + padX;
    const minY = item.y - layout.ascent - padY;
    const maxY = item.y + layout.descent + padY;
    if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
      if (mode !== 'free') return 'block';
      const centerX = item.anchor === 'center' ? item.x : item.x + item.width / 2;
      const centerY = item.y - layout.ascent * 0.4;
      const dist = Math.hypot(x - centerX, y - centerY);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = item.key;
      }
    }
  }
  return bestKey;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getFontFormat(dataUrl: string): 'woff2' | 'opentype' | 'truetype' {
  if (dataUrl.startsWith('data:font/otf')) return 'opentype';
  if (dataUrl.startsWith('data:font/ttf')) return 'truetype';
  return 'woff2';
}

function appendSvgItems(
  doc: XMLDocument,
  svgNs: string,
  parent: Element,
  d: Design,
  items: PositionedItem[],
): void {
  for (const item of items) {
    if (!item.text) continue;
    const textEl = doc.createElementNS(svgNs, 'text');
    textEl.setAttribute('x', item.x.toFixed(2));
    textEl.setAttribute('y', item.y.toFixed(2));
    textEl.setAttribute('xml:space', 'preserve');

    if (item.isArabic) {
      textEl.setAttribute('direction', 'rtl');
      textEl.setAttribute('unicode-bidi', 'embed');
      if (item.anchor === 'center') {
        textEl.setAttribute('text-anchor', 'middle');
      } else {
        textEl.setAttribute('x', (item.x + item.width).toFixed(2));
        textEl.setAttribute('text-anchor', 'start');
      }
    } else {
      textEl.setAttribute('text-anchor', item.anchor === 'center' ? 'middle' : 'start');
      if (d.tracking !== 0) {
        textEl.setAttribute('letter-spacing', `${d.tracking}px`);
      }
    }

    if (item.rotation !== 0) {
      const deg = (item.rotation * 180) / Math.PI;
      textEl.setAttribute('transform', `rotate(${deg.toFixed(2)} ${item.x.toFixed(2)} ${item.y.toFixed(2)})`);
    }

    textEl.textContent = item.text;
    parent.appendChild(textEl);
  }
}

function buildSvgDocument(
  d: Design,
  family: string,
  dataUrl: string,
  resolvedWeight: number,
  items: PositionedItem[],
): string {
  const svgNs = 'http://www.w3.org/2000/svg';
  const doc = document.implementation.createDocument(svgNs, 'svg', null);
  const svg = doc.documentElement;

  svg.setAttribute('xmlns', svgNs);
  svg.setAttribute('viewBox', `0 0 ${SHEET_WIDTH} ${SHEET_HEIGHT}`);
  svg.setAttribute('width', String(SHEET_WIDTH));
  svg.setAttribute('height', String(SHEET_HEIGHT));

  const defs = doc.createElementNS(svgNs, 'defs');
  const style = doc.createElementNS(svgNs, 'style');
  style.setAttribute('type', 'text/css');
  const format = getFontFormat(dataUrl);
  style.textContent = `@font-face { font-family: '${family}'; src: url('${dataUrl}') format('${format}'); font-weight: ${resolvedWeight}; font-style: normal; }`;
  defs.appendChild(style);
  svg.appendChild(defs);

  const bg = doc.createElementNS(svgNs, 'rect');
  bg.setAttribute('width', String(SHEET_WIDTH));
  bg.setAttribute('height', String(SHEET_HEIGHT));
  bg.setAttribute('fill', PAPER);
  svg.appendChild(bg);

  const group = doc.createElementNS(svgNs, 'g');
  group.setAttribute('fill', INK);
  group.setAttribute('font-family', `'${family}'`);
  group.setAttribute('font-size', String(d.size));
  group.setAttribute('font-weight', String(resolvedWeight));

  const mode = getDirectionMode(d);
  const angleDeg = d.angle ?? 0;

  const appendPass = (target: Element) => {
    if (mode === 'straight' && angleDeg !== 0) {
      const rotGroup = doc.createElementNS(svgNs, 'g');
      rotGroup.setAttribute('transform', `rotate(${angleDeg} ${SHEET_WIDTH / 2} ${SHEET_HEIGHT / 2})`);
      appendSvgItems(doc, svgNs, rotGroup, d, items);
      target.appendChild(rotGroup);
    } else {
      appendSvgItems(doc, svgNs, target, d, items);
    }
  };

  appendPass(group);

  if (mode === 'mirror' || d.mirror) {
    const mirrorGroup = doc.createElementNS(svgNs, 'g');
    mirrorGroup.setAttribute('opacity', '0.72');
    mirrorGroup.setAttribute('transform', `translate(${SHEET_WIDTH}, 0) scale(-1, 1)`);
    appendPass(mirrorGroup);
    group.appendChild(mirrorGroup);
  }

  svg.appendChild(group);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(svg)}`;
}

export async function paint(canvas: HTMLCanvasElement, d: Design): Promise<void> {
  validateDesignBounds(d);
  const token = (paintTokens.get(canvas) ?? 0) + 1;
  paintTokens.set(canvas, token);

  const loaded = await loadFont(d.font, d.weight).catch(() => ({ family: 'Arial' }));
  if (paintTokens.get(canvas) !== token) {
    return;
  }

  const resolvedWeight = getResolvedWeight(d.font, d.weight);
  const dpr = typeof window !== 'undefined'
    ? Math.max(1, Math.min(window.devicePixelRatio || 1, 2))
    : 1;

  const { layout } = renderToCanvas(canvas, d, loaded.family, resolvedWeight, dpr, d.guides);
  const mode = getDirectionMode(d);
  if (mode === 'straight' && layout.overflow) {
    throw new RangeError('Text overflows the 800x500 sheet.');
  }
}

export async function download(d: Design, format: 'svg' | 'png'): Promise<void> {
  validateDesignBounds(d);
  const loaded = await loadFont(d.font, d.weight);
  const resolvedWeight = getResolvedWeight(d.font, d.weight);

  const offscreen = document.createElement('canvas');
  const { layout, items } = renderToCanvas(offscreen, d, loaded.family, resolvedWeight, 2, false);
  const mode = getDirectionMode(d);
  if (mode === 'straight' && layout.overflow) {
    throw new RangeError('Text overflows the 800x500 sheet and cannot be exported.');
  }

  if (format === 'png') {
    const blob = await new Promise<Blob>((resolve, reject) => {
      offscreen.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to encode PNG export.'));
      }, 'image/png');
    });
    triggerBlobDownload(blob, 'typolab-sheet.png');
    return;
  }

  const svgText = buildSvgDocument(d, loaded.family, loaded.dataUrl, resolvedWeight, items);
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  triggerBlobDownload(blob, 'typolab-sheet.svg');
}
