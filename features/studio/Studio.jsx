import { useFontFamily } from '../../shared/useFontFamily.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { checkEntitlement, requestUpgrade } from '../../shared/entitlements.ts';
import { fonts, isArabicFont, uploadFont } from '../../shared/fonts.ts';
import { consumeStudioLaunch, useSide } from '../../shared/side.ts';
import { saveBoard, useProgress } from '../../shared/storage.ts';
import { download, hasArabic, hitTestCanvas, paint } from './render.ts';
import { arabicGlyphName, arabicGlyphs, glyphName, glyphs } from './glyphs.ts';
import { ARABIC_CALLIGRAPHY_PRESETS, DIRECTION_MODES, ENGLISH_PRESETS } from './presets.ts';
import './studio.css';

const initialDesign = {
  text: 'Typography is the craft\nof giving language a body.',
  font: 'Inter',
  weight: 700,
  size: 80,
  tracking: 0,
  leading: 1.15,
  align: 'left',
  casing: 'none',
  guides: false,
  direction: 'straight',
  angle: 0,
  mirror: false,
  rtl: false,
  offsets: {},
};

function mergePreset(base, preset) {
  if (!preset) return base;
  const { side: _side, label: _label, ...designFields } = preset;
  return {
    ...base,
    ...designFields,
    offsets: designFields.offsets ? { ...designFields.offsets } : {},
  };
}

export default function Studio({ boardId }) {
  const side = useSide();
  const isAr = side === 'ar';
  const progress = useProgress();
  const savedBoard = boardId ? progress.boards.find((board) => board.id === boardId) : null;

  const [initialLaunch] = useState(() => (savedBoard?.design ? null : consumeStudioLaunch()));

  const [design, setDesign] = useState(() => {
    if (savedBoard?.design) return savedBoard.design;
    if (initialLaunch) {
      const base = initialLaunch.side === 'ar' || isAr
        ? mergePreset(initialDesign, ARABIC_CALLIGRAPHY_PRESETS[0].design)
        : initialDesign;
      return mergePreset(base, initialLaunch);
    }
    return isAr ? mergePreset(initialDesign, ARABIC_CALLIGRAPHY_PRESETS[0].design) : initialDesign;
  });

  const [tab, setTab] = useState('type');
  const [glyphSet, setGlyphSet] = useState(() => (isAr || initialLaunch?.side === 'ar' ? 'ar' : 'en'));
  const [notice, setNotice] = useState(() => {
    if (savedBoard?.design) {
      const isMissing = savedBoard.design.font.startsWith('local-') && !fonts.some((entry) => entry.id === savedBoard.design.font);
      return isMissing
        ? (isAr ? 'استخدمت هذه اللوحة خطاً محلياً. أعد اختيار ملف الخط للمتابعة.' : 'This board used a local font. Reselect that font to continue.')
        : (isAr ? 'تم فتح اللوحة.' : 'Board reopened.');
    }
    if (initialLaunch?.label) {
      return isAr ? `تم تطبيق: ${initialLaunch.label}` : `Applied: ${initialLaunch.label}`;
    }
    return '';
  });
  const [busy, setBusy] = useState('');
  const [overflow, setOverflow] = useState(false);
  const [activeGlyph, setActiveGlyph] = useState(() => (isAr || initialLaunch?.side === 'ar' ? 'لا' : 'A'));
  const [draggingKey, setDraggingKey] = useState(null);

  const canvasRef = useRef(null);
  const dialRef = useRef(null);
  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const dragRef = useRef(null);
  const dialDragRef = useRef(false);
  const rangeRef = useRef({ start: design.text.length, end: design.text.length });
  const loadedBoardIdRef = useRef(boardId ?? null);

  const font = useMemo(() => fonts.find((entry) => entry.id === design.font), [design.font]);
  const family = useFontFamily(design.font, design.weight);
  const weights = font?.weights ?? [400];
  const missingLocal = design.font.startsWith('local-') && !font;
  const presets = isAr ? ARABIC_CALLIGRAPHY_PRESETS : ENGLISH_PRESETS;
  const orderedFonts = useMemo(() => {
    if (!isAr) return fonts;
    return [
      ...fonts.filter((f) => isArabicFont(f.id) || f.id.startsWith('local-')),
      ...fonts.filter((f) => !isArabicFont(f.id) && !f.id.startsWith('local-')),
    ];
  }, [isAr]);

  useEffect(() => {
    const nextBoardId = boardId ?? null;
    if (nextBoardId === loadedBoardIdRef.current) {
      return;
    }
    loadedBoardIdRef.current = nextBoardId;

    if (savedBoard?.design) {
      const nextDesign = savedBoard.design;
      const isMissing = nextDesign.font.startsWith('local-') && !fonts.some((entry) => entry.id === nextDesign.font);
      setDesign(nextDesign);
      rangeRef.current = { start: nextDesign.text.length, end: nextDesign.text.length };
      setNotice(
        isMissing
          ? (isAr ? 'استخدمت هذه اللوحة خطاً محلياً. أعد اختيار ملف الخط للمتابعة.' : 'This board used a local font. Reselect that font to continue.')
          : (isAr ? 'تم فتح اللوحة.' : 'Board reopened.'),
      );
      return;
    }

    const launch = consumeStudioLaunch();
    if (launch) {
      setDesign((prev) => {
        const next = mergePreset(prev, launch);
        rangeRef.current = { start: next.text.length, end: next.text.length };
        return next;
      });
      if (launch.side === 'ar' || hasArabic(launch.text || '') || (launch.font && isArabicFont(launch.font))) {
        setGlyphSet('ar');
        setActiveGlyph('لا');
      }
      if (launch.label) {
        setNotice(isAr ? `تم تطبيق: ${launch.label}` : `Applied: ${launch.label}`);
      }
    }
  }, [boardId]);

  useEffect(() => {
    setGlyphSet(isAr || isArabicFont(design.font) || hasArabic(design.text) ? 'ar' : 'en');
  }, [isAr, design.font]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || missingLocal) return;
    let live = true;
    paint(canvas, design).then(() => {
      if (live) setOverflow(false);
    }).catch((error) => {
      if (!live) return;
      setOverflow(error instanceof RangeError);
      if (!(error instanceof RangeError)) setNotice(error?.message || 'Could not render this font.');
    });
    return () => { live = false; };
  }, [design, missingLocal]);

  const update = useCallback((key, value) => setDesign((previous) => ({ ...previous, [key]: value })), []);

  const applyPreset = (preset) => {
    setDesign((prev) => {
      const next = mergePreset(prev, preset.design);
      rangeRef.current = { start: next.text.length, end: next.text.length };
      return next;
    });
    setNotice(isAr ? `تم اختيار نمط ${preset.label}` : `Applied ${preset.label} preset`);
  };

  const setDirection = (modeMeta) => {
    setDesign((prev) => ({
      ...prev,
      direction: modeMeta.id,
      angle: modeMeta.defaultAngle,
      mirror: modeMeta.id === 'mirror',
    }));
  };

  const rememberSelection = () => {
    const input = textareaRef.current;
    if (input) {
      rangeRef.current = { start: input.selectionStart, end: input.selectionEnd };
      const selected = design.text.slice(input.selectionStart, input.selectionEnd);
      if (Array.from(selected).length === 1) setActiveGlyph(selected);
    }
  };

  const insertGlyph = (glyph) => {
    const input = textareaRef.current;
    const start = Math.min(rangeRef.current.start, design.text.length);
    const end = Math.min(rangeRef.current.end, design.text.length);
    const nextText = design.text.slice(0, start) + glyph + design.text.slice(end);
    if (nextText.length > 10000) {
      setNotice(
        isAr
          ? 'حدّد نصاً لاستبداله أو احذف بعض الأحرف قبل الإدراج. الحد الأقصى هو 10,000.'
          : 'Select text to replace or delete characters before inserting more. The limit is 10,000.',
      );
      return;
    }
    const caret = start + glyph.length;
    update('text', nextText);
    rangeRef.current = { start: caret, end: caret };
    setActiveGlyph(glyph);
    requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(caret, caret); });
  };

  const gated = (key, action) => {
    if (!checkEntitlement(key)) { requestUpgrade(); return; }
    action();
  };

  const exportAs = (format) => gated('studio.export', async () => {
    setBusy(isAr ? `جارٍ تجهيز ${format.toUpperCase()}…` : `Preparing ${format.toUpperCase()}…`);
    setNotice('');
    try {
      await download(design, format);
      setNotice(isAr ? `تم تنزيل ${format.toUpperCase()}.` : `${format.toUpperCase()} downloaded.`);
    } catch (error) {
      setNotice(error?.message || 'Export failed.');
    } finally {
      setBusy('');
    }
  });

  const chooseFont = async (file) => {
    if (!file) return;
    gated('studio.uploadFont', async () => {
      setBusy(isAr ? 'جارٍ تحميل الخط المحلي…' : 'Loading local font…');
      setNotice('');
      try {
        const id = await uploadFont(file);
        setDesign((previous) => ({ ...previous, font: id, weight: 400 }));
        setNotice(isAr ? `تم تحميل ${file.name} على هذا الجهاز.` : `${file.name} loaded on this device.`);
      } catch (error) {
        setNotice(error?.message || 'Font could not be loaded.');
      } finally {
        setBusy('');
        if (fileRef.current) fileRef.current.value = '';
      }
    });
  };

  const save = () => {
    try {
      saveBoard(design);
      setNotice(isAr ? 'تم الحفظ في لوحتك.' : 'Saved to your board.');
    } catch (error) {
      setNotice(error?.message || 'Could not save this board.');
    }
  };

  // Canvas pointer / touch drag handlers
  const toSheetCoords = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * 800,
      y: ((event.clientY - rect.top) / rect.height) * 500,
    };
  };

  const handleCanvasPointerDown = (event) => {
    const pt = toSheetCoords(event);
    if (!pt) return;
    const hitKey = hitTestCanvas(design, pt.x, pt.y) || (design.direction === 'free' ? null : 'block');
    if (!hitKey) return;
    const orig = design.offsets?.[hitKey] ?? { x: 0, y: 0 };
    dragRef.current = { key: hitKey, startX: pt.x, startY: pt.y, origX: orig.x, origY: orig.y };
    setDraggingKey(hitKey);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleCanvasPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    const pt = toSheetCoords(event);
    if (!pt) return;
    const dx = pt.x - drag.startX;
    const dy = pt.y - drag.startY;
    setDesign((prev) => ({
      ...prev,
      offsets: {
        ...(prev.offsets ?? {}),
        [drag.key]: { x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) },
      },
    }));
  };

  const handleCanvasPointerUp = (event) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDraggingKey(null);
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  // Direction Dial pointer / touch handlers
  const updateAngleFromPointer = (event) => {
    const dial = dialRef.current;
    if (!dial) return;
    const rect = dial.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const deg = Math.round((Math.atan2(event.clientY - cy, event.clientX - cx) * 180) / Math.PI);
    update('angle', deg);
  };

  const handleDialKeyDown = (event) => {
    const current = design.angle ?? 0;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      update('angle', Math.min(180, current + 5));
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      update('angle', Math.max(-180, current - 5));
    }
  };

  const activeDirection = design.direction ?? (design.mirror ? 'mirror' : 'straight');
  const currentAngle = design.angle ?? 0;
  const hasOffsets = Boolean(design.offsets && Object.keys(design.offsets).length > 0);
  const shownGlyphs = glyphSet === 'ar' ? arabicGlyphs : glyphs;
  const getGlyphLabel = (g) => (glyphSet === 'ar' ? arabicGlyphName(g) : glyphName(g));
  const textIsRtl = Boolean(design.rtl) || hasArabic(design.text) || isArabicFont(design.font);

  return (
    <section id="studio" aria-labelledby="studio-title">
      <header className="studio-heading">
        <div>
          <p className="kicker">{isAr ? 'تطبيق / 01' : 'Practice / 01'}</p>
          <h1 id="studio-title">{isAr ? 'استوديو الخط' : 'The type studio'}<span>.</span></h1>
        </div>
        <button type="button" className="btn studio-save" onClick={save}>
          {isAr ? 'احفظ في لوحتي' : 'Save to my board'} <span aria-hidden="true">↗</span>
        </button>
      </header>

      <div className="studio-presets-bar" aria-label={isAr ? 'أنماط الخط' : 'Calligraphy & type presets'}>
        <span className="studio-presets-label">{isAr ? 'أنماط الخط' : 'Presets'}</span>
        <div className="studio-presets-row">
          {presets.map((preset) => (
            <button
              type="button"
              key={preset.id}
              className="studio-preset-chip"
              aria-pressed={design.presetId === preset.id}
              onClick={() => applyPreset(preset)}
            >
              <strong>{preset.label}</strong>
              <span>{preset.subtitle}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="studio-layout">
        <div className="studio-workspace">
          <div className="studio-sheet-wrap">
            <div className="studio-sheet" aria-label={isAr ? 'لوحة الخط الحية' : 'Live typography sheet'}>
              <canvas
                ref={canvasRef}
                className={`studio-canvas${draggingKey ? ' is-dragging' : ''}`}
                aria-label={isAr ? 'معاينة الخط المرسومة' : 'Rendered typography specimen'}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
              />
              {missingLocal && (
                <div className="studio-missing-font">
                  <b>{isAr ? 'الخط المحلي غير متاح' : 'Local font unavailable'}</b>
                  <span>{isAr ? 'أعد اختيار ملف الخط لاستعادة مظهر هذه اللوحة.' : 'Reselect the font file to restore this board’s appearance.'}</span>
                  <button type="button" onClick={() => fileRef.current?.click()}>
                    {isAr ? 'إعادة اختيار الخط' : 'Reselect font'}
                  </button>
                </div>
              )}
              {overflow && (
                <span className="studio-clipped">
                  {isAr ? 'النص يتجاوز اللوحة · صغّر الحجم أو النص' : 'Clipped to sheet · reduce size or text'}
                </span>
              )}
            </div>
            <div className="studio-sheet-caption">
              <span>
                {activeDirection === 'free'
                  ? (isAr ? 'لوحة / 800 × 500 · اسحب أي حرف لتحريكه بحرية' : 'SPECIMEN / 800 × 500 · DRAG ANY LETTER FREELY')
                  : (isAr ? 'لوحة / 800 × 500 · اسحب النص للتحريك' : 'SPECIMEN / 800 × 500 · DRAG TO REPOSITION')}
              </span>
              <span>
                {design.font} · {design.weight}
                {family === 'Arial' && !missingLocal && (isAr ? ' · معاينة بديلة' : ' · Fallback preview')}
              </span>
            </div>
          </div>

          <div className="studio-mobile-tabs" role="tablist" aria-label={isAr ? 'أدوات الاستوديو' : 'Studio controls'}>
            <button type="button" role="tab" aria-selected={tab === 'type'} onClick={() => setTab('type')}>
              {isAr ? 'إعدادات الخط' : 'Type settings'}
            </button>
            <button type="button" role="tab" aria-selected={tab === 'glyphs'} onClick={() => setTab('glyphs')}>
              {isAr ? 'الأحرف والتشكيل' : 'Glyph drawer'}
            </button>
          </div>

          <div className="studio-editor">
            <label htmlFor="studio-text" className="studio-label">
              <span>{isAr ? 'نصّك' : 'Your text'}</span>
              <span>{design.text.length.toLocaleString()} / 10,000</span>
            </label>
            <textarea
              id="studio-text"
              ref={textareaRef}
              dir={textIsRtl ? 'rtl' : 'ltr'}
              value={design.text}
              maxLength={10000}
              onChange={(event) => {
                update('text', event.target.value);
                rangeRef.current = { start: event.target.selectionStart, end: event.target.selectionEnd };
              }}
              onSelect={rememberSelection}
              onKeyUp={rememberSelection}
              onMouseUp={rememberSelection}
              spellCheck="false"
            />

            <div className="studio-control-tabs" role="tablist" aria-label={isAr ? 'تحرير النموذج' : 'Edit specimen'}>
              <button type="button" role="tab" aria-selected={tab === 'type'} onClick={() => setTab('type')}>
                {isAr ? 'الإعدادات' : 'Settings'}
              </button>
              <button type="button" role="tab" aria-selected={tab === 'glyphs'} onClick={() => setTab('glyphs')}>
                {isAr ? 'الأحرف' : 'Glyphs'}
              </button>
            </div>

            <div hidden={tab !== 'type'} className="studio-settings" role="tabpanel">
              <div className="studio-direction-panel">
                <div className="studio-direction-modes">
                  <span className="studio-sub-label">{isAr ? 'اتجاه التكوين' : 'Direction'}</span>
                  <div className="studio-direction-chips">
                    {DIRECTION_MODES.map((mode) => (
                      <button
                        type="button"
                        key={mode.id}
                        className="studio-dir-chip"
                        aria-pressed={activeDirection === mode.id}
                        onClick={() => setDirection(mode)}
                      >
                        {isAr ? mode.labelAr : mode.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="studio-dial-wrap">
                  <span className="studio-sub-label">
                    {isAr ? 'الزاوية' : 'Angle'} <b>{currentAngle}°</b>
                  </span>
                  <div className="studio-dial-row">
                    <div
                      ref={dialRef}
                      className="studio-dial"
                      role="slider"
                      tabIndex={0}
                      aria-label={isAr ? 'قرص زاوية الاتجاه' : 'Direction angle dial'}
                      aria-valuemin={-180}
                      aria-valuemax={180}
                      aria-valuenow={currentAngle}
                      onKeyDown={handleDialKeyDown}
                      onPointerDown={(e) => {
                        dialDragRef.current = true;
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        updateAngleFromPointer(e);
                      }}
                      onPointerMove={(e) => {
                        if (dialDragRef.current) updateAngleFromPointer(e);
                      }}
                      onPointerUp={(e) => {
                        dialDragRef.current = false;
                        e.currentTarget.releasePointerCapture?.(e.pointerId);
                      }}
                    >
                      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
                        <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.25" />
                        <line
                          x1="32"
                          y1="32"
                          x2={32 + 22 * Math.cos((currentAngle * Math.PI) / 180)}
                          y2={32 + 22 * Math.sin((currentAngle * Math.PI) / 180)}
                          stroke="var(--accent)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <circle cx="32" cy="32" r="3.5" fill="var(--ink)" />
                      </svg>
                    </div>
                    <div className="studio-dial-actions">
                      <button type="button" className="studio-quiet-button" onClick={() => update('angle', 0)}>
                        {isAr ? 'تصفير 0°' : 'Reset 0°'}
                      </button>
                      {hasOffsets && (
                        <button type="button" className="studio-quiet-button" onClick={() => update('offsets', {})}>
                          {isAr ? 'إعادة الموضع' : 'Reset drag'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <label className="studio-field studio-family">
                <span>{isAr ? 'الخط' : 'Family'}</span>
                <select
                  value={font ? design.font : ''}
                  onChange={(event) => {
                    const selected = fonts.find((entry) => entry.id === event.target.value);
                    if (selected) {
                      setDesign((previous) => ({
                        ...previous,
                        font: selected.id,
                        weight: selected.weights.includes(previous.weight) ? previous.weight : selected.weights[0],
                        rtl: isArabicFont(selected.id) ? true : previous.rtl,
                      }));
                    }
                  }}
                >
                  <option value="" disabled>{isAr ? 'اختر خطاً' : 'Choose a font'}</option>
                  {orderedFonts.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                      {entry.script === 'arabic' ? ' · عربي' : ''}
                      {entry.id.startsWith('local-') ? ' · local' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="studio-field">
                <span>{isAr ? 'السُّمك' : 'Weight'}</span>
                <select
                  value={weights.includes(design.weight) ? design.weight : weights[0]}
                  onChange={(event) => update('weight', Number(event.target.value))}
                >
                  {weights.map((weight) => <option key={weight} value={weight}>{weight}</option>)}
                </select>
              </label>

              <label className="studio-field">
                <span>{isAr ? 'الحجم' : 'Size'} <b>{design.size}px</b></span>
                <input type="range" min="12" max="180" step="1" value={design.size} onChange={(event) => update('size', Number(event.target.value))} />
              </label>

              <label className="studio-field">
                <span>{isAr ? 'التباعد' : 'Tracking'} <b>{design.tracking}px</b></span>
                <input type="range" min="-4" max="24" step="0.5" value={design.tracking} onChange={(event) => update('tracking', Number(event.target.value))} />
              </label>

              <label className="studio-field">
                <span>{isAr ? 'تباعد الأسطر' : 'Leading'} <b>{design.leading.toFixed(2)}</b></span>
                <input type="range" min="0.8" max="2" step="0.05" value={design.leading} onChange={(event) => update('leading', Number(event.target.value))} />
              </label>

              <label className="studio-field">
                <span>{isAr ? 'المحاذاة' : 'Alignment'}</span>
                <select value={design.align} onChange={(event) => update('align', event.target.value)}>
                  <option value="left">{isAr ? 'يسار' : 'Left'}</option>
                  <option value="center">{isAr ? 'وسط' : 'Center'}</option>
                  <option value="right">{isAr ? 'يمين' : 'Right'}</option>
                </select>
              </label>

              <label className="studio-field">
                <span>{isAr ? 'حالة الأحرف' : 'Case'}</span>
                <select value={design.casing} onChange={(event) => update('casing', event.target.value)}>
                  <option value="none">{isAr ? 'كما كُتب' : 'As typed'}</option>
                  <option value="uppercase">{isAr ? 'أحرف كبيرة' : 'Uppercase'}</option>
                  <option value="lowercase">{isAr ? 'أحرف صغيرة' : 'Lowercase'}</option>
                </select>
              </label>

              <label className="studio-toggle">
                <input type="checkbox" checked={design.guides} onChange={(event) => update('guides', event.target.checked)} />
                <span>{isAr ? 'إظهار خطوط الأساس والمرشدات' : 'Show baseline & x-height guides'}</span>
              </label>

              <label className="studio-toggle">
                <input type="checkbox" checked={Boolean(design.mirror)} onChange={(event) => update('mirror', event.target.checked)} />
                <span>{isAr ? 'انعكاس مرآوي بصري (يحفظ اتجاه القراءة)' : 'Visual mirror symmetry (keeps RTL shaping)'}</span>
              </label>

              <div className="studio-upload">
                <div>
                  <b>{isAr ? 'استخدم خطاً محلياً' : 'Use a local font'}</b>
                  <small>{isAr ? 'TTF أو OTF أو WOFF2 · يبقى على جهازك' : 'TTF, OTF, or WOFF2 · stays on this device'}</small>
                </div>
                <button type="button" className="studio-quiet-button" onClick={() => gated('studio.uploadFont', () => fileRef.current?.click())}>
                  {isAr ? 'اختر ملفاً' : 'Choose file'}
                </button>
                <input ref={fileRef} type="file" accept=".ttf,.otf,.woff2,font/ttf,font/otf,font/woff2" hidden onChange={(event) => chooseFont(event.target.files?.[0])} />
              </div>
            </div>

            {tab === 'glyphs' && (
              <div className="studio-glyph-panel" role="tabpanel">
                <div className="studio-glyph-heading">
                  <div>
                    <p className="kicker">{isAr ? 'الحرف / يونيكود' : 'Character / Unicode'}</p>
                    <h2>{getGlyphLabel(activeGlyph)}</h2>
                  </div>
                  <div className="studio-glyph-tools">
                    <button
                      type="button"
                      className="studio-quiet-button"
                      onClick={() => setGlyphSet((prev) => (prev === 'ar' ? 'en' : 'ar'))}
                    >
                      {glyphSet === 'ar' ? 'Latin' : 'عربي'}
                    </button>
                    <code>U+{activeGlyph.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}</code>
                  </div>
                </div>
                <div className="studio-glyph-grid" style={{ fontFamily: family, fontWeight: design.weight }}>
                  {shownGlyphs.map((glyph) => (
                    <button
                      type="button"
                      key={glyph}
                      aria-label={`Insert ${getGlyphLabel(glyph)}, U+${glyph.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`}
                      onMouseEnter={() => setActiveGlyph(glyph)}
                      onFocus={() => setActiveGlyph(glyph)}
                      onClick={() => insertGlyph(glyph)}
                    >
                      {glyph === ' ' ? '␠' : glyph}
                    </button>
                  ))}
                </div>
                <p className="studio-glyph-hint">
                  {isAr
                    ? 'اختر حرفاً أو حركة تشكيل لإدراجه في موضع المؤشر (يدعم لا والكشيدة).'
                    : 'Select text in the editor, then choose a character to replace it.'}
                </p>
              </div>
            )}

            <div className="studio-export">
              <span className="studio-export-label">{isAr ? 'تصدير اللوحة / 2×' : 'Export sheet / 2×'}</span>
              <button type="button" onClick={() => exportAs('svg')}>SVG <span aria-hidden="true">↗</span></button>
              <button type="button" onClick={() => exportAs('png')}>PNG <span aria-hidden="true">↗</span></button>
            </div>
            <div className="studio-feedback" aria-live="polite">
              {busy || notice || (overflow ? (isAr ? 'المعاينة مقصوصة عند حافة اللوحة. يجب أن يتناسب التصدير معها.' : 'Preview clipped at the sheet edge. Exports need to fit.') : '')}
            </div>
          </div>
        </div>

        <aside className="studio-side-note">
          <p className="kicker">{isAr ? 'عدّل متغيراً واحداً' : 'Make a small change'}</p>
          <p>{isAr ? 'جرّب تغيير الخط أو الاتجاه أو الزاوية خطوةً بخطوة، ولاحظ أثر النسبة والإيقاع.' : 'Adjust one variable at a time. Compare the rhythm before and after.'}</p>
          <div className="studio-side-mark" aria-hidden="true">{isAr ? 'ض' : 'Aa'}<span>↗</span></div>
          <p className="studio-font-credit">
            {isAr
              ? 'خطوط مفتوحة المصدر من Google Fonts (رخصة OFL) موثّقة في صفحة المراجع.'
              : 'Open fonts from Google Fonts; font licenses linked in the app credits.'}
          </p>
        </aside>
      </div>
    </section>
  );
}
