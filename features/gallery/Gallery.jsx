import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { checkEntitlement, requestUpgrade } from '../../shared/entitlements.ts';
import { loadFont } from '../../shared/fonts.ts';
import { launchStudio, useSide } from '../../shared/side.ts';
import { LEVELS } from '../../shared/storage.ts';
import {
  ARABIC_DIRECTIONS,
  ARABIC_READING_RAIL,
  ARABIC_SPECIMENS,
  ARABIC_STYLES,
} from './arabicData.ts';
import { CONCEPTS, READING_RAIL, SPECIMENS } from './data.ts';
import './gallery.css';

const FALLBACK_STACK_EN = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const FALLBACK_STACK_AR =
  '"Amiri", "Noto Naskh Arabic", "Geeza Pro", "Tahoma", "Helvetica Neue", Helvetica, Arial, sans-serif';

const EN_DIRECTIONS = [
  { id: 'straight', label: 'Straight' },
  { id: 'vertical', label: 'Vertical' },
  { id: 'radial', label: 'Radial' },
  { id: 'diagonal', label: 'Diagonal' },
  { id: 'free', label: 'Free' },
  { id: 'mirror', label: 'Mirror' },
];

const AR_LEVEL_LABELS = {
  Beginner: 'مبتدئ',
  Intermediate: 'متوسط',
  Expert: 'متقدم',
};

function faceKey(fontId, weight) {
  return `${fontId}::${weight}`;
}

function collectFontPairs(items) {
  const map = new Map();
  for (const item of items) {
    map.set(faceKey(item.fontId, item.weight), { id: item.fontId, weight: item.weight });
    if (item.secondaryFontId && item.secondaryWeight) {
      map.set(faceKey(item.secondaryFontId, item.secondaryWeight), {
        id: item.secondaryFontId,
        weight: item.secondaryWeight,
      });
    }
  }
  return Array.from(map.entries());
}

const AR_FONT_PAIRS = collectFontPairs(ARABIC_SPECIMENS);
const EN_FONT_PAIRS = collectFontPairs(SPECIMENS);

function FilterGroup({ labelId, label, allLabel, options, activeValue, onSelect, firstButtonRef }) {
  return (
    <div className="gallery-filter-group">
      <span className="kicker" id={labelId}>
        {label}
      </span>
      <div className="gallery-chips" role="group" aria-labelledby={labelId}>
        <button
          ref={firstButtonRef}
          type="button"
          className="chip"
          aria-pressed={activeValue === 'All'}
          onClick={() => onSelect('All')}
        >
          {allLabel}
        </button>
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className="chip"
            aria-pressed={activeValue === opt.id}
            onClick={() => onSelect(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function renderArabicArt(item, primaryFamily) {
  const primaryStyle = { fontFamily: primaryFamily, fontWeight: item.weight };
  const direction = item.direction || 'straight';

  let body;
  if (direction === 'vertical') {
    const words = item.specimenText.split(/\s+/).filter(Boolean);
    body = (
      <div className="gallery-ar-vertical-stack">
        {words.map((word, idx) => (
          <span key={`${idx}-${word}`} className="gallery-ar-vertical-word">
            {word}
          </span>
        ))}
      </div>
    );
  } else if (direction === 'free') {
    const words = item.specimenText.split(/\s+/).filter(Boolean);
    body = (
      <div className="gallery-ar-free-field">
        {words.map((word, idx) => (
          <span
            key={`${idx}-${word}`}
            className={`gallery-ar-free-word gallery-ar-free-pos-${idx % 3}`}
          >
            {word}
          </span>
        ))}
      </div>
    );
  } else if (direction === 'mirror') {
    body = (
      <div className="gallery-ar-mirror-wrap">
        <p className="gallery-ar-headline">{item.specimenText}</p>
        <p className="gallery-ar-headline gallery-ar-mirror-echo" aria-hidden="true">
          {item.specimenText}
        </p>
      </div>
    );
  } else if (direction === 'radial') {
    body = (
      <div className="gallery-ar-radial-ring">
        <p className="gallery-ar-headline">{item.specimenText}</p>
      </div>
    );
  } else {
    body = <p className="gallery-ar-headline">{item.specimenText}</p>;
  }

  return (
    <div
      className={`gallery-art gallery-ar-art gallery-ar-dir-${direction}`}
      style={primaryStyle}
      dir="rtl"
      lang="ar"
    >
      {body}
      {item.subline && <p className="gallery-art-sub">{item.subline}</p>}
    </div>
  );
}

function renderEnglishArt(item, primaryFamily, secondaryFamily) {
  const { composition } = item;
  const primaryStyle = { fontFamily: primaryFamily, fontWeight: item.weight };
  const secondaryStyle = secondaryFamily
    ? { fontFamily: secondaryFamily, fontWeight: item.secondaryWeight ?? 400 }
    : undefined;
  const dirClass = `gallery-en-dir-${item.direction || 'straight'}`;

  switch (composition.kind) {
    case 'kerning-pair':
      return (
        <div className={`gallery-art gallery-art-kerning ${dirClass}`} style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          {composition.headline === 'AVATAR' ? (
            <>
              <div className="gallery-kerning-word" aria-label={composition.headline}>
                <span>A</span>
                <span className="gallery-kern-tight">V</span>
                <span className="gallery-kern-tight">A</span>
                <span>TAR</span>
              </div>
              <div className="gallery-carets" aria-hidden="true">
                <span />
                <span />
              </div>
            </>
          ) : (
            <p className="gallery-specimen-headline">{composition.headline}</p>
          )}
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
        </div>
      );

    case 'caps-track':
      return (
        <div className={`gallery-art gallery-art-caps ${dirClass}`} style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-caps-line">{composition.headline}</p>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
        </div>
      );

    case 'columns':
      return (
        <div className={`gallery-art gallery-art-columns ${dirClass}`} style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-specimen-headline">{composition.headline}</p>
          <div className="gallery-mini-cols" aria-hidden="true">
            <span>01</span>
            <span>02</span>
            <span>03</span>
          </div>
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );

    case 'baseline':
      return (
        <div className={`gallery-art gallery-art-baseline ${dirClass}`} style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-specimen-headline">{composition.headline}</p>
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );

    case 'contrast-glyph':
      return (
        <div className={`gallery-art gallery-art-contrast ${dirClass}`} style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-giant-glyph">{composition.headline}</p>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );

    case 'tabular':
      return (
        <div className={`gallery-art gallery-art-tabular ${dirClass}`} style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <div className="gallery-tabular-stack">
            <span className="gallery-tabular-lead">{composition.headline}</span>
            {composition.subline &&
              composition.subline.split('\n').map((line) => (
                <span key={line} className="gallery-tabular-row">
                  {line}
                </span>
              ))}
          </div>
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );

    case 'hanging':
      return (
        <div className={`gallery-art gallery-art-hanging ${dirClass}`} style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <blockquote className="gallery-hanging-quote">{composition.headline}</blockquote>
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );

    case 'pairing-editorial':
    case 'pairing-technical':
      return (
        <div className={`gallery-art gallery-art-pairing ${dirClass}`} style={primaryStyle}>
          <span className="gallery-art-kicker" style={secondaryStyle}>
            {composition.kicker}
          </span>
          <p className="gallery-specimen-headline">{composition.headline}</p>
          {composition.body && (
            <p className="gallery-art-body" style={secondaryStyle}>
              {composition.body}
            </p>
          )}
        </div>
      );

    default:
      return (
        <div
          className={`gallery-art gallery-art-${composition.kind} ${dirClass}`}
          style={primaryStyle}
        >
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-specimen-headline">{composition.headline}</p>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );
  }
}

function ReadingRail({ isArabic }) {
  const entries = isArabic ? ARABIC_READING_RAIL : READING_RAIL;

  return (
    <aside className="gallery-reading-rail" aria-labelledby="reading-rail-title">
      <div className="gallery-rail-head">
        <p className="kicker">
          {isArabic ? 'قراءات إضافية / أرشيفات موثّقة' : 'FURTHER READING / VERIFIED ARCHIVES'}
        </p>
        <h2 id="reading-rail-title">
          {isArabic ? 'مراجع وأرشيفات الخط العربي' : 'External specimen references'}
        </h2>
      </div>
      <ul className="gallery-rail-list">
        {entries.map((entry) => (
          <li key={entry.id} className="gallery-rail-item">
            <span className="gallery-rail-source">{entry.source}</span>
            <a
              className="gallery-rail-link"
              href={entry.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {entry.title} <span aria-hidden="true">↗</span>
            </a>
            <p>{entry.note}</p>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default function Gallery() {
  const side = useSide();
  const isArabic = side === 'ar';

  const [levelFilter, setLevelFilter] = useState('All');
  const [conceptFilter, setConceptFilter] = useState('All');
  const [styleFilter, setStyleFilter] = useState('All');
  const [directionFilter, setDirectionFilter] = useState('All');
  const [faces, setFaces] = useState({});

  const firstFilterRef = useRef(null);
  const mountedRef = useRef(true);
  const requestedKeysRef = useRef(new Set());

  const loadPair = useCallback((key, id, weight) => {
    setFaces((prev) => ({
      ...prev,
      [key]: { status: 'loading' },
    }));

    loadFont(id, weight)
      .then((loaded) => {
        if (!mountedRef.current) return;
        setFaces((prev) => ({
          ...prev,
          [key]: { status: 'ready', family: loaded.family },
        }));
      })
      .catch((err) => {
        if (!mountedRef.current) return;
        setFaces((prev) => ({
          ...prev,
          [key]: {
            status: 'error',
            error: err instanceof Error ? err.message : 'Unable to load specimen face.',
          },
        }));
      });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setLevelFilter('All');
    setConceptFilter('All');
    setStyleFilter('All');
    setDirectionFilter('All');
  }, [side]);

  const activeFontPairs = isArabic ? AR_FONT_PAIRS : EN_FONT_PAIRS;

  useEffect(() => {
    for (const [key, pair] of activeFontPairs) {
      if (!requestedKeysRef.current.has(key)) {
        requestedKeysRef.current.add(key);
        loadPair(key, pair.id, pair.weight);
      }
    }
  }, [activeFontPairs, loadPair]);

  const hasAllAccess = checkEntitlement('gallery.all');

  const availableSpecimens = useMemo(() => {
    const source = isArabic ? ARABIC_SPECIMENS : SPECIMENS;
    return hasAllAccess ? source : source.slice(0, 3);
  }, [isArabic, hasAllAccess]);

  const filteredSpecimens = useMemo(() => {
    return availableSpecimens.filter((item) => {
      const levelOk = levelFilter === 'All' || item.level === levelFilter;
      const directionOk = directionFilter === 'All' || item.direction === directionFilter;
      if (isArabic) {
        const styleOk = styleFilter === 'All' || item.style === styleFilter;
        return styleOk && directionOk && levelOk;
      }
      const conceptOk = conceptFilter === 'All' || item.concept === conceptFilter;
      return levelOk && conceptOk && directionOk;
    });
  }, [availableSpecimens, isArabic, levelFilter, styleFilter, conceptFilter, directionFilter]);

  const isFiltered = isArabic
    ? styleFilter !== 'All' || directionFilter !== 'All' || levelFilter !== 'All'
    : levelFilter !== 'All' || conceptFilter !== 'All' || directionFilter !== 'All';

  const failedPairs = useMemo(
    () => activeFontPairs.filter(([key]) => faces[key]?.status === 'error'),
    [activeFontPairs, faces]
  );

  function clearFilters(restoreFocus = false) {
    setLevelFilter('All');
    setConceptFilter('All');
    setStyleFilter('All');
    setDirectionFilter('All');
    if (restoreFocus && firstFilterRef.current) {
      firstFilterRef.current.focus();
    }
  }

  function retryAllFailed() {
    for (const [key, pair] of failedPairs) {
      loadPair(key, pair.id, pair.weight);
    }
  }

  const conceptLabelMap = useMemo(() => {
    const map = {};
    for (const c of CONCEPTS) {
      map[c.id] = c.label;
    }
    return map;
  }, []);

  const arStyleLabelMap = useMemo(() => {
    const map = {};
    for (const s of ARABIC_STYLES) {
      map[s.id] = s.label;
    }
    return map;
  }, []);

  const arDirectionLabelMap = useMemo(() => {
    const map = {};
    for (const d of ARABIC_DIRECTIONS) {
      map[d.id] = d.label;
    }
    return map;
  }, []);

  const enDirectionLabelMap = useMemo(() => {
    const map = {};
    for (const d of EN_DIRECTIONS) {
      map[d.id] = d.label;
    }
    return map;
  }, []);

  const levelOptions = useMemo(
    () =>
      LEVELS.map((level) => ({
        id: level,
        label: isArabic ? AR_LEVEL_LABELS[level] ?? level : level,
      })),
    [isArabic]
  );

  const fallbackStack = isArabic ? FALLBACK_STACK_AR : FALLBACK_STACK_EN;

  function handleOpenInStudio(item) {
    if (item.studioPreset) {
      launchStudio(item.studioPreset);
      return;
    }
    launchStudio({
      side: isArabic ? 'ar' : 'en',
      label: item.title,
      text: isArabic ? item.specimenText : item.composition.headline,
      font: item.fontId,
      weight: item.weight,
      direction: item.direction || 'straight',
      rtl: isArabic,
    });
  }

  return (
    <section
      id="gallery"
      aria-labelledby="gallery-title"
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : 'en'}
    >
      <header className="gallery-masthead">
        <p className="kicker">
          {isArabic ? 'أبحاث / معرض الخط العربي' : 'GALLERY / CURATED SPECIMEN WALL'}
        </p>
        <h1 id="gallery-title">
          {isArabic ? (
            'أبحاث — الخط العربي'
          ) : (
            <>
              Type in use,
              <br />
              closely read.
            </>
          )}
        </h1>
        <p className="gallery-deck">
          {isArabic
            ? 'أربعة وعشرون نموذجاً حيّاً للخطوط العربية والزخرفة الطباعية. صفِّ حسب النمط أو الاتجاه أو المستوى لقراءة «لماذا تعمل» وافتح أي نموذج مباشرة في الاستوديو.'
            : 'Sixty live specimens set in open-licensed faces. Filter by level, concept, or direction to study what each typographic decision does.'}
        </p>
      </header>

      <div
        className="gallery-controls"
        aria-label={isArabic ? 'تصفية النماذج' : 'Filter specimens'}
      >
        <div className="gallery-filter-row">
          {isArabic ? (
            <>
              <FilterGroup
                labelId="gallery-style-label"
                label="النمط"
                allLabel="الكل"
                options={ARABIC_STYLES}
                activeValue={styleFilter}
                onSelect={setStyleFilter}
                firstButtonRef={firstFilterRef}
              />
              <FilterGroup
                labelId="gallery-direction-label"
                label="الاتجاه"
                allLabel="الكل"
                options={ARABIC_DIRECTIONS}
                activeValue={directionFilter}
                onSelect={setDirectionFilter}
              />
              <FilterGroup
                labelId="gallery-level-label"
                label="المستوى"
                allLabel="الكل"
                options={levelOptions}
                activeValue={levelFilter}
                onSelect={setLevelFilter}
              />
            </>
          ) : (
            <>
              <FilterGroup
                labelId="gallery-level-label"
                label="Level"
                allLabel="All"
                options={levelOptions}
                activeValue={levelFilter}
                onSelect={setLevelFilter}
                firstButtonRef={firstFilterRef}
              />
              <FilterGroup
                labelId="gallery-concept-label"
                label="Concept"
                allLabel="All"
                options={CONCEPTS}
                activeValue={conceptFilter}
                onSelect={setConceptFilter}
              />
              <FilterGroup
                labelId="gallery-direction-label"
                label="Direction"
                allLabel="All"
                options={EN_DIRECTIONS}
                activeValue={directionFilter}
                onSelect={setDirectionFilter}
              />
            </>
          )}
        </div>

        <div className="gallery-status-bar">
          <p className="gallery-count" aria-live="polite">
            {isArabic ? (
              <>
                عرض <strong>{filteredSpecimens.length}</strong> من أصل {availableSpecimens.length}{' '}
                نموذجاً
              </>
            ) : (
              <>
                Showing <strong>{filteredSpecimens.length}</strong> of {availableSpecimens.length}{' '}
                specimens
              </>
            )}
          </p>
          <div className="gallery-status-actions">
            {failedPairs.length > 0 && (
              <button type="button" className="gallery-text-btn" onClick={retryAllFailed}>
                {isArabic
                  ? `إعادة تحميل الخطوط (${failedPairs.length})`
                  : `Retry offline faces (${failedPairs.length})`}
              </button>
            )}
            <button
              type="button"
              className="gallery-clear-btn"
              disabled={!isFiltered}
              onClick={() => clearFilters(false)}
            >
              {isArabic ? 'مسح الفلاتر' : 'Clear filters'}
            </button>
          </div>
        </div>
      </div>

      {filteredSpecimens.length === 0 ? (
        <div className="gallery-empty" role="status">
          <p className="kicker">
            {isArabic ? 'لا توجد نتائج مطابقة' : 'NO MATCHING SPECIMENS'}
          </p>
          <h2>
            {isArabic ? 'لا توجد نماذج تطابق الفلاتر المحددة.' : 'No prints match these filters.'}
          </h2>
          <p>
            {isArabic
              ? 'امسح الفلاتر للعودة إلى عرض جميع نماذج الخط العربي.'
              : 'Clear the active filters to return to the full specimen wall.'}
          </p>
          <button type="button" className="btn" onClick={() => clearFilters(true)}>
            {isArabic ? 'مسح الفلاتر' : 'Clear filters'}
          </button>
        </div>
      ) : (
        <div
          className="gallery-wall"
          aria-label={isArabic ? 'معرض نماذج الخط العربي' : 'Specimen prints'}
        >
          {filteredSpecimens.map((item) => {
            const pKey = faceKey(item.fontId, item.weight);
            const primaryFace = faces[pKey];
            const primaryFamily =
              primaryFace?.status === 'ready' && primaryFace.family
                ? `"${primaryFace.family}", ${fallbackStack}`
                : fallbackStack;

            let secondaryFamily;
            let secondaryFace;
            if (!isArabic && item.secondaryFontId && item.secondaryWeight) {
              const sKey = faceKey(item.secondaryFontId, item.secondaryWeight);
              secondaryFace = faces[sKey];
              secondaryFamily =
                secondaryFace?.status === 'ready' && secondaryFace.family
                  ? `"${secondaryFace.family}", ${fallbackStack}`
                  : fallbackStack;
            }

            const hasError =
              primaryFace?.status === 'error' || secondaryFace?.status === 'error';

            const headLabel = isArabic
              ? `${item.number} / ${arStyleLabelMap[item.style] ?? item.style} · ${
                  arDirectionLabelMap[item.direction] ?? item.direction
                }`
              : `${item.number} / ${conceptLabelMap[item.concept]}${
                  item.direction ? ` · ${enDirectionLabelMap[item.direction] ?? item.direction}` : ''
                }`;

            const levelBadge = isArabic
              ? AR_LEVEL_LABELS[item.level] ?? item.level
              : item.level;

            return (
              <article
                key={item.id}
                className={`gallery-print gallery-surface-${item.surface} gallery-span-${item.span}`}
              >
                <div className="gallery-print-head">
                  <span className="gallery-print-num">{headLabel}</span>
                  <span className="gallery-print-level">{levelBadge}</span>
                </div>

                {item.accentMark && <span className="gallery-accent-mark" aria-hidden="true" />}

                <div className="gallery-specimen-stage">
                  {isArabic
                    ? renderArabicArt(item, primaryFamily)
                    : renderEnglishArt(item, primaryFamily, secondaryFamily)}
                </div>

                {hasError && (
                  <div className="gallery-face-warning" role="status">
                    <span>
                      {isArabic
                        ? 'تعذّر تحميل الخط حالياً — يُعرض الخط البديل.'
                        : 'Specimen face unavailable offline — showing fallback.'}
                    </span>
                    <button
                      type="button"
                      className="gallery-retry-btn"
                      onClick={() => {
                        if (primaryFace?.status === 'error') {
                          loadPair(pKey, item.fontId, item.weight);
                        }
                        if (
                          !isArabic &&
                          item.secondaryFontId &&
                          item.secondaryWeight &&
                          secondaryFace?.status === 'error'
                        ) {
                          loadPair(
                            faceKey(item.secondaryFontId, item.secondaryWeight),
                            item.secondaryFontId,
                            item.secondaryWeight
                          );
                        }
                      }}
                    >
                      {isArabic ? 'إعادة المحاولة' : 'Retry face'}
                    </button>
                  </div>
                )}

                <div className="gallery-print-body">
                  <div className="gallery-print-title-row">
                    <h2>{item.title}</h2>
                    <span className="gallery-print-meta">
                      {isArabic ? `${item.fontId} · ${item.weight}` : item.composition.meta}
                    </span>
                  </div>
                  <p className="gallery-print-why">
                    {isArabic && <strong className="gallery-why-label">لماذا تعمل: </strong>}
                    {item.why}
                  </p>
                </div>

                <footer className="gallery-print-foot">
                  <div className="gallery-foot-meta">
                    {!isArabic && (
                      <span className="gallery-font-label">
                        {item.secondaryFontId
                          ? `${item.fontId} + ${item.secondaryFontId}`
                          : item.fontId}
                      </span>
                    )}
                    <a
                      className="gallery-credit-link"
                      href={item.creditUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {item.creditName} <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                  <button
                    type="button"
                    className="gallery-studio-btn"
                    onClick={() => handleOpenInStudio(item)}
                  >
                    {isArabic ? 'افتح في الاستوديو' : 'Open in Studio'}
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {!hasAllAccess && (
        <div className="gallery-upgrade-banner">
          <div>
            <p className="kicker">
              {isArabic ? 'الأرشيف الكامل للنماذج' : 'FULL SPECIMEN ARCHIVE'}
            </p>
            <p>
              {isArabic
                ? `افتح جميع النماذج الحيّة (${ARABIC_SPECIMENS.length}) والدراسات المقارنة.`
                : `Unlock all ${SPECIMENS.length} live specimens and comparative studies.`}
            </p>
          </div>
          <button type="button" className="btn" onClick={() => requestUpgrade()}>
            {isArabic ? 'فتح المعرض الكامل' : 'Unlock full wall'}
          </button>
        </div>
      )}

      <ReadingRail isArabic={isArabic} />
    </section>
  );
}

export { Gallery };
