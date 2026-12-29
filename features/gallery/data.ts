import { fonts } from '../../shared/fonts.ts';
import type { DirectionMode, StudioLaunchPreset } from '../../shared/side.ts';
import type { Level } from '../../shared/storage.ts';

export type Concept =
  | 'hierarchy'
  | 'kerning'
  | 'grid'
  | 'contrast'
  | 'pairing'
  | 'micro-typography';

export const CONCEPTS: readonly { id: Concept; label: string }[] = [
  { id: 'hierarchy', label: 'Hierarchy' },
  { id: 'kerning', label: 'Kerning' },
  { id: 'grid', label: 'Grid' },
  { id: 'contrast', label: 'Contrast' },
  { id: 'pairing', label: 'Pairing' },
  { id: 'micro-typography', label: 'Micro-typography' },
];

export type Specimen = {
  id: string;
  number: string;
  title: string;
  concept: Concept;
  level: Level;
  fontId: string;
  weight: number;
  secondaryFontId?: string;
  secondaryWeight?: number;
  creditName: string;
  creditUrl: string;
  why: string;
  surface: 'paper' | 'ink';
  span: '5' | '6' | '7';
  accentMark?: boolean;
  direction?: DirectionMode;
  studioPreset?: StudioLaunchPreset;
  composition: {
    kind:
      | 'scale'
      | 'cascade'
      | 'kerning-pair'
      | 'caps-track'
      | 'columns'
      | 'baseline'
      | 'contrast-glyph'
      | 'slab-reverse'
      | 'pairing-editorial'
      | 'pairing-technical'
      | 'tabular'
      | 'hanging';
    kicker: string;
    headline: string;
    subline?: string;
    body?: string;
    meta?: string;
  };
};

export type ReadingLink = {
  id: string;
  source: 'Typewolf' | 'Fonts In Use';
  title: string;
  url: string;
  note: string;
};

function catalogUrl(fontId: string): string {
  const entry = fonts.find((f) => f.id === fontId);
  if (!entry || !entry.url) {
    throw new Error(`Missing catalog credit URL for "${fontId}".`);
  }
  return entry.url;
}

const ORIGINAL_SPECIMENS: readonly Specimen[] = [
  {
    id: 'scale-by-ratio',
    number: '01',
    title: 'Scale by Ratio',
    concept: 'hierarchy',
    level: 'Beginner',
    fontId: 'Inter',
    weight: 700,
    creditName: 'Inter · Google Fonts',
    creditUrl: catalogUrl('Inter'),
    why: 'A 3:1 jump between display heading and body copy establishes reading order before a single word is read.',
    surface: 'paper',
    span: '7',
    accentMark: true,
    composition: {
      kind: 'scale',
      kicker: '48 PX / 16 PX · 3:1 RATIO',
      headline: 'Form follows clarity.',
      subline: 'Lead the eye with deliberate size steps rather than decorative dividers.',
      meta: 'Display 700 · Body 400',
    },
  },
  {
    id: 'editorial-cascade',
    number: '02',
    title: 'Editorial Cascade',
    concept: 'hierarchy',
    level: 'Intermediate',
    fontId: 'DM Serif Display',
    weight: 400,
    creditName: 'DM Serif Display · Google Fonts',
    creditUrl: catalogUrl('DM Serif Display'),
    why: 'Tight 0.96 line-height holds multi-line display type as one unified block above the airy metadata line.',
    surface: 'ink',
    span: '5',
    composition: {
      kind: 'cascade',
      kicker: 'ISSUE 04 · LEAD',
      headline: 'Quiet authority in large serif.',
      body: 'When headlines stack, tighten leading so ascenders and descenders lock together.',
      meta: 'Leading 0.96 · Reversed ground',
    },
  },
  {
    id: 'diagonal-pairings',
    number: '03',
    title: 'Diagonal Pairings',
    concept: 'kerning',
    level: 'Beginner',
    fontId: 'Playfair Display',
    weight: 700,
    creditName: 'Playfair Display · Google Fonts',
    creditUrl: catalogUrl('Playfair Display'),
    why: 'Opposing diagonals like A and V leave visual gaps unless optically tucked closer at display sizes.',
    surface: 'ink',
    span: '5',
    accentMark: true,
    composition: {
      kind: 'kerning-pair',
      kicker: 'OPTICAL KERNING · DISPLAY',
      headline: 'AVATAR',
      subline: 'A–V–A negative space balanced',
      meta: 'Optical pair check · 700',
    },
  },
  {
    id: 'all-caps-tracking',
    number: '04',
    title: 'All-Caps Tracking',
    concept: 'kerning',
    level: 'Intermediate',
    fontId: 'Space Grotesk',
    weight: 700,
    creditName: 'Space Grotesk · Google Fonts',
    creditUrl: catalogUrl('Space Grotesk'),
    why: 'Uppercase letters share uniform height and need positive tracking (+0.14em) so counters breathe.',
    surface: 'paper',
    span: '7',
    composition: {
      kind: 'caps-track',
      kicker: 'TRACKING +0.14 EM',
      headline: 'SWISS EXHIBITION',
      subline: 'Never track lowercase body text wide; reserve open letter-spacing for capitals.',
      meta: 'Uppercase · Open counters',
    },
  },
  {
    id: 'modular-column',
    number: '05',
    title: 'Modular Column',
    concept: 'grid',
    level: 'Intermediate',
    fontId: 'Work Sans',
    weight: 500,
    creditName: 'Work Sans · Google Fonts',
    creditUrl: catalogUrl('Work Sans'),
    why: 'Aligning folios, captions, and text blocks to shared vertical axes makes asymmetrical layouts feel calm.',
    surface: 'paper',
    span: '6',
    composition: {
      kind: 'columns',
      kicker: '3-COLUMN MEASURE',
      headline: 'Grid as quiet scaffolding',
      body: 'Shared vertical rails let varied text lengths coexist without visual clutter.',
      meta: 'Col 01 · Col 02 · Col 03',
    },
  },
  {
    id: 'swiss-baseline',
    number: '06',
    title: 'Swiss Baseline',
    concept: 'grid',
    level: 'Expert',
    fontId: 'Source Sans 3',
    weight: 600,
    creditName: 'Source Sans 3 · Google Fonts',
    creditUrl: catalogUrl('Source Sans 3'),
    why: 'Locking headlines and marginalia to multiples of the body line-height creates rhythm across columns.',
    surface: 'ink',
    span: '6',
    accentMark: true,
    composition: {
      kind: 'baseline',
      kicker: '8 PX BASELINE INCREMENTS',
      headline: 'Measure & Rhythm',
      body: '45–75 characters per line keeps the return sweep effortless across long-form reading.',
      meta: 'Baseline grid · 600',
    },
  },
  {
    id: 'thick-and-hairline',
    number: '07',
    title: 'Thick & Hairline',
    concept: 'contrast',
    level: 'Beginner',
    fontId: 'Playfair Display',
    weight: 400,
    creditName: 'Playfair Display · Google Fonts',
    creditUrl: catalogUrl('Playfair Display'),
    why: 'High stroke contrast between vertical stems and razor-thin serifs shines at large sizes on clean paper.',
    surface: 'paper',
    span: '5',
    composition: {
      kind: 'contrast-glyph',
      kicker: 'STROKE MODULATION',
      headline: 'Rg&',
      subline: 'High-contrast serifs command attention in titles; avoid them below 14 px.',
      meta: 'Transitional serif · 400',
    },
  },
  {
    id: 'slab-vs-ink',
    number: '08',
    title: 'Slab vs. Ink',
    concept: 'contrast',
    level: 'Intermediate',
    fontId: 'Arvo',
    weight: 700,
    creditName: 'Arvo · Google Fonts',
    creditUrl: catalogUrl('Arvo'),
    why: 'Sturdy, low-contrast slab serifs hold their crisp edges even when reversed in white on deep ink.',
    surface: 'ink',
    span: '7',
    composition: {
      kind: 'slab-reverse',
      kicker: 'REVERSAL LEGIBILITY',
      headline: 'HOLD THE LINE',
      subline: 'Thick, bracketed terminals resist halation on dark grounds.',
      meta: 'Geometric slab · 700',
    },
  },
  {
    id: 'serif-meets-ui',
    number: '09',
    title: 'Serif Meets UI',
    concept: 'pairing',
    level: 'Beginner',
    fontId: 'Libre Baskerville',
    weight: 700,
    secondaryFontId: 'Inter',
    secondaryWeight: 400,
    creditName: 'Libre Baskerville · Google Fonts',
    creditUrl: catalogUrl('Libre Baskerville'),
    why: 'Warm editorial serif headings paired with neutral grotesque sans labels separate voice from interface.',
    surface: 'paper',
    span: '7',
    composition: {
      kind: 'pairing-editorial',
      kicker: 'LIBRE BASKERVILLE + INTER',
      headline: 'The Literary Review',
      body: 'Neutral UI sans handles dates, tags, and controls while the serif carries the editorial voice.',
      meta: 'Serif 700 · Sans 400',
    },
  },
  {
    id: 'humanist-and-mono',
    number: '10',
    title: 'Humanist & Mono',
    concept: 'pairing',
    level: 'Expert',
    fontId: 'Lora',
    weight: 600,
    secondaryFontId: 'IBM Plex Mono',
    secondaryWeight: 400,
    creditName: 'Lora · Google Fonts',
    creditUrl: catalogUrl('Lora'),
    why: 'Calligraphic serif prose gains precision when paired with a crisp monospaced face for data and notes.',
    surface: 'paper',
    span: '5',
    accentMark: true,
    composition: {
      kind: 'pairing-technical',
      kicker: 'LORA + IBM PLEX MONO',
      headline: 'Field Specimen 09',
      body: 'FIG. 09 — 18.4 MM · INDEX 400',
      meta: 'Warm prose · Technical index',
    },
  },
  {
    id: 'tabular-figures',
    number: '11',
    title: 'Tabular Figures',
    concept: 'micro-typography',
    level: 'Expert',
    fontId: 'Space Mono',
    weight: 700,
    creditName: 'Space Mono · Google Fonts',
    creditUrl: catalogUrl('Space Mono'),
    why: 'Equal-width numerals keep financial columns, timestamps, and indices vertically aligned without jitter.',
    surface: 'ink',
    span: '6',
    composition: {
      kind: 'tabular',
      kicker: 'TABULAR LINING NUMERALS',
      headline: '01:48.92',
      subline: '02:04.15\n03:19.07',
      meta: 'Fixed-width figures · 700',
    },
  },
  {
    id: 'hanging-quotes',
    number: '12',
    title: 'Hanging Quotes & Dashes',
    concept: 'micro-typography',
    level: 'Expert',
    fontId: 'Roboto Slab',
    weight: 400,
    creditName: 'Roboto Slab · Google Fonts',
    creditUrl: catalogUrl('Roboto Slab'),
    why: 'Pulling opening quotation marks into the left margin keeps the vertical edge of the text block optically flush.',
    surface: 'paper',
    span: '6',
    accentMark: true,
    composition: {
      kind: 'hanging',
      kicker: 'OPTICAL MARGIN ALIGNMENT',
      headline: '“Type is a quiet art—until it isn’t.”',
      body: 'Use true em-dashes (—) for breaks and en-dashes (–) for numeric ranges.',
      meta: 'Hanging punctuation · 400',
    },
  },
];

type ExtraSpecimen = Omit<Specimen, 'id' | 'number' | 'creditName' | 'creditUrl' | 'studioPreset'> & {
  title: string;
  direction: DirectionMode;
};

const EXTRA_SPECIMENS: readonly ExtraSpecimen[] = [
  { title: 'Three-Step Ladder', concept: 'hierarchy', level: 'Beginner', fontId: 'Inter', weight: 700, direction: 'straight', why: 'A clear three-step size ladder makes title, deck, and caption read in one pass.', surface: 'paper', span: '6', composition: { kind: 'scale', kicker: 'TITLE / DECK / CAPTION', headline: 'A useful order', subline: 'Three sizes, one reading path.', meta: 'Hierarchy · 3 levels' } },
  { title: 'Quiet Subhead', concept: 'hierarchy', level: 'Intermediate', fontId: 'Lora', weight: 600, direction: 'vertical', why: 'A narrow vertical column gives the subhead a distinct role while preserving a calm hierarchy.', surface: 'ink', span: '5', composition: { kind: 'cascade', kicker: 'SECTION 02', headline: 'Read the room', body: 'A compact subhead can guide a long page without competing with its title.', meta: 'Display / support' } },
  { title: 'Index of Attention', concept: 'hierarchy', level: 'Expert', fontId: 'Space Mono', weight: 700, direction: 'radial', why: 'A repeated index radiates from a single focal point, making hierarchy spatial as well as typographic.', surface: 'paper', span: '5', accentMark: true, composition: { kind: 'scale', kicker: 'FOCUS · 01', headline: 'Look here first', subline: 'Then follow the evidence outward.', meta: 'Radial emphasis' } },
  { title: 'Sideways Signal', concept: 'hierarchy', level: 'Beginner', fontId: 'DM Serif Display', weight: 400, direction: 'diagonal', why: 'The angled lead line creates a strong first stop before the supporting copy settles into place.', surface: 'ink', span: '6', composition: { kind: 'cascade', kicker: 'A / B / C', headline: 'Signal before detail', body: 'Keep the strongest phrase brief so it remains legible at a glance.', meta: 'Diagonal lead' } },
  { title: 'Open Reading Field', concept: 'hierarchy', level: 'Intermediate', fontId: 'Work Sans', weight: 500, direction: 'free', why: 'Independent placement lets the eye discover a lead, then connect it to secondary notes.', surface: 'paper', span: '7', composition: { kind: 'columns', kicker: 'FIELD NOTE 04', headline: 'A map of ideas', body: 'Place labels where their relationships become visible.', meta: 'Open composition' } },
  { title: 'Echoed Headline', concept: 'hierarchy', level: 'Expert', fontId: 'Playfair Display', weight: 700, direction: 'mirror', why: 'A mirrored visual echo frames the central phrase while the text itself remains in normal reading order.', surface: 'ink', span: '5', composition: { kind: 'contrast-glyph', kicker: 'VISUAL ECHO', headline: 'Voice & form', subline: 'One phrase, two visual balances.', meta: 'Mirror axis' } },
  { title: 'AV Optical Pair', concept: 'kerning', level: 'Beginner', fontId: 'Playfair Display', weight: 700, direction: 'straight', why: 'The diagonal strokes of A and V create a wedge that needs optical tightening.', surface: 'paper', span: '5', accentMark: true, composition: { kind: 'kerning-pair', kicker: 'PAIR STUDY · AV', headline: 'AVATAR', subline: 'Close the wedge by eye.', meta: 'Optical pair' } },
  { title: 'Vertical Punctuation', concept: 'kerning', level: 'Intermediate', fontId: 'Roboto Slab', weight: 400, direction: 'vertical', why: 'Vertical setting exposes how punctuation spacing and line breaks affect a narrow measure.', surface: 'ink', span: '5', composition: { kind: 'hanging', kicker: 'NARROW MEASURE', headline: 'Wait—look closer.', body: 'A line break changes the pause as much as the mark.', meta: 'Punctuation rhythm' } },
  { title: 'Orbiting Pairs', concept: 'kerning', level: 'Expert', fontId: 'Space Grotesk', weight: 700, direction: 'radial', why: 'Radial placement makes each pair’s negative space easy to compare around a shared center.', surface: 'paper', span: '6', composition: { kind: 'kerning-pair', kicker: 'AV · WA · TA', headline: 'PAIR / SPACE', subline: 'Compare the gaps around the ring.', meta: 'Optical spacing' } },
  { title: 'Angled Wordmarks', concept: 'kerning', level: 'Beginner', fontId: 'Inter', weight: 700, direction: 'diagonal', why: 'A diagonal wordmark tests whether spacing stays even as the baseline changes direction.', surface: 'ink', span: '6', composition: { kind: 'caps-track', kicker: 'ANGLE TEST', headline: 'MOVE WITH CARE', subline: 'Keep each gap visually steady.', meta: 'Tracked capitals' } },
  { title: 'Loose Pair Lab', concept: 'kerning', level: 'Intermediate', fontId: 'IBM Plex Mono', weight: 400, direction: 'free', why: 'Free placement lets individual pairs be compared without the distraction of a fixed line.', surface: 'paper', span: '7', composition: { kind: 'kerning-pair', kicker: 'PAIR LAB', headline: 'To / Wa / Ly', body: 'Inspect the shape of the gap, not just its measured width.', meta: 'Pair comparison' } },
  { title: 'Counterbalance', concept: 'kerning', level: 'Expert', fontId: 'DM Serif Display', weight: 400, direction: 'mirror', why: 'A visual mirror makes unequal side bearings apparent while preserving the original letter sequence.', surface: 'ink', span: '5', composition: { kind: 'contrast-glyph', kicker: 'BALANCE TEST', headline: 'AV · VA', subline: 'Compare the white shapes.', meta: 'Visual reflection' } },
  { title: 'Baseline Blocks', concept: 'grid', level: 'Beginner', fontId: 'Work Sans', weight: 500, direction: 'straight', why: 'Shared baselines make labels and captions feel related even when their sizes differ.', surface: 'paper', span: '6', composition: { kind: 'baseline', kicker: 'BASELINE / 8 PX', headline: 'One steady line', body: 'Align the label, title, and note to a common rhythm.', meta: 'Shared alignment' } },
  { title: 'Column of Notes', concept: 'grid', level: 'Intermediate', fontId: 'Source Sans 3', weight: 600, direction: 'vertical', why: 'A vertical stack of notes makes a narrow column feel intentional and easy to scan.', surface: 'ink', span: '5', composition: { kind: 'columns', kicker: 'COLUMN B', headline: 'Notes in sequence', body: 'Consistent starts help short lines read as a set.', meta: 'Vertical rail' } },
  { title: 'Radial Register', concept: 'grid', level: 'Expert', fontId: 'Space Mono', weight: 700, direction: 'radial', why: 'A radial register distributes labels around a center while keeping their index system consistent.', surface: 'paper', span: '6', composition: { kind: 'tabular', kicker: 'REGISTER · 06', headline: '01  02  03', subline: '04  05  06', meta: 'Shared center' } },
  { title: 'Slanted Columns', concept: 'grid', level: 'Beginner', fontId: 'Inter', weight: 600, direction: 'diagonal', why: 'The angled structure adds movement while repeated column starts retain a reliable grid.', surface: 'ink', span: '7', composition: { kind: 'columns', kicker: 'FIELD / 03', headline: 'A grid in motion', body: 'Repeat the measure even when the frame tilts.', meta: 'Diagonal structure' } },
  { title: 'Loose Grid Study', concept: 'grid', level: 'Intermediate', fontId: 'Lora', weight: 600, direction: 'free', why: 'A loose grid allows varied text blocks to breathe while maintaining shared alignment anchors.', surface: 'paper', span: '6', composition: { kind: 'columns', kicker: 'STUDY 12', headline: 'Anchors & gaps', body: 'Use a few repeatable alignments to make freedom feel deliberate.', meta: 'Flexible grid' } },
  { title: 'Reflected Margins', concept: 'grid', level: 'Expert', fontId: 'IBM Plex Mono', weight: 400, direction: 'mirror', why: 'A mirrored page structure highlights whether margins and folios carry equal visual weight.', surface: 'ink', span: '5', composition: { kind: 'baseline', kicker: 'LEFT / RIGHT', headline: 'Balanced margins', body: 'The page reverses visually; reading remains ordinary.', meta: 'Mirror structure' } },
  { title: 'Stem & Hairline', concept: 'contrast', level: 'Beginner', fontId: 'Playfair Display', weight: 400, direction: 'straight', why: 'Strong thick and thin strokes create contrast that is clearest at display scale.', surface: 'paper', span: '5', composition: { kind: 'contrast-glyph', kicker: 'STROKE CONTRAST', headline: 'Aa Rg &', subline: 'Fine strokes need adequate size.', meta: 'Serif detail' } },
  { title: 'Vertical Weight', concept: 'contrast', level: 'Intermediate', fontId: 'Arvo', weight: 700, direction: 'vertical', why: 'A vertical slab setting emphasizes the sturdy weight and compact counters of the face.', surface: 'ink', span: '5', composition: { kind: 'slab-reverse', kicker: 'WEIGHT STUDY', headline: 'BUILT TO LAST', subline: 'Broad forms hold in a narrow field.', meta: 'Slab · 700' } },
  { title: 'Light Around Type', concept: 'contrast', level: 'Expert', fontId: 'DM Serif Display', weight: 400, direction: 'radial', why: 'Radial spacing turns the open counters and surrounding negative space into part of the contrast.', surface: 'paper', span: '6', composition: { kind: 'contrast-glyph', kicker: 'FORM / FIELD', headline: 'Light & shadow', subline: 'Read the white as carefully as the ink.', meta: 'Counterform' } },
  { title: 'Tilted Reverse', concept: 'contrast', level: 'Beginner', fontId: 'Roboto Slab', weight: 700, direction: 'diagonal', why: 'Heavy slab forms stay legible on a dark ground even when the line moves diagonally.', surface: 'ink', span: '6', composition: { kind: 'slab-reverse', kicker: 'REVERSED / 700', headline: 'STAY VISIBLE', subline: 'Keep counters open on dark fields.', meta: 'Reverse contrast' } },
  { title: 'Free Form Contrast', concept: 'contrast', level: 'Intermediate', fontId: 'Space Grotesk', weight: 500, direction: 'free', why: 'Independent word placement compares size and weight without relying on a conventional line.', surface: 'paper', span: '7', composition: { kind: 'contrast-glyph', kicker: 'WEIGHT / SCALE', headline: 'Bold   calm', body: 'Contrast can come from scale, placement, or stroke.', meta: 'Two voices' } },
  { title: 'Double Impression', concept: 'contrast', level: 'Expert', fontId: 'Playfair Display', weight: 700, direction: 'mirror', why: 'A mirrored silhouette makes the difference between the letterform and its surrounding field visible.', surface: 'ink', span: '5', composition: { kind: 'contrast-glyph', kicker: 'FORM + REFLECTION', headline: 'Presence', subline: 'A visual echo gives the form a foil.', meta: 'Mirror contrast' } },
  { title: 'Serif & Grotesque', concept: 'pairing', level: 'Beginner', fontId: 'Libre Baskerville', weight: 700, direction: 'straight', why: 'A bookish serif headline and neutral sans support copy separate editorial voice from utility.', surface: 'paper', span: '7', composition: { kind: 'pairing-editorial', kicker: 'LIBRE BASKERVILLE + INTER', headline: 'The Sunday Index', body: 'A restrained interface lets the headline carry its own character.', meta: 'Editorial pairing' } },
  { title: 'Vertical Pairing', concept: 'pairing', level: 'Intermediate', fontId: 'Lora', weight: 600, direction: 'vertical', why: 'A vertical pairing gives the expressive serif a narrow stage and lets the sans-serif labels orient it.', surface: 'ink', span: '5', composition: { kind: 'pairing-editorial', kicker: 'LORA / INTERFACE SANS', headline: 'Reading / room', body: 'Labels provide context beside the display voice.', meta: 'Two roles' } },
  { title: 'Radial Pair Notes', concept: 'pairing', level: 'Expert', fontId: 'DM Serif Display', weight: 400, direction: 'radial', why: 'A shared radial center ties the serif statement to concise technical notes around it.', surface: 'paper', span: '6', composition: { kind: 'pairing-technical', kicker: 'DISPLAY + DATA', headline: 'A field guide', body: 'FIG. 04 · 18 MM · INDEX 02', meta: 'Voice / evidence' } },
  { title: 'Diagonal Voices', concept: 'pairing', level: 'Beginner', fontId: 'Playfair Display', weight: 700, direction: 'diagonal', why: 'The display serif leads on a diagonal while a compact sans line stabilizes the composition.', surface: 'ink', span: '6', composition: { kind: 'pairing-editorial', kicker: 'DISPLAY / SUPPORT', headline: 'A new direction', body: 'Let the quiet line carry the practical detail.', meta: 'Contrast in role' } },
  { title: 'Open Technical Pair', concept: 'pairing', level: 'Intermediate', fontId: 'IBM Plex Mono', weight: 400, direction: 'free', why: 'Free placement separates data labels from prose while keeping the two voices visibly related.', surface: 'paper', span: '7', composition: { kind: 'pairing-technical', kicker: 'PLEX MONO + LORA', headline: 'Archive / 2026', body: 'SERIES 08 · BOX 14 · ENTRY 03', meta: 'Index meets narrative' } },
  { title: 'Mirrored Voices', concept: 'pairing', level: 'Expert', fontId: 'Libre Baskerville', weight: 700, direction: 'mirror', why: 'A visual reflection balances two typographic roles without reversing the words users read.', surface: 'ink', span: '5', composition: { kind: 'pairing-editorial', kicker: 'VOICE / UTILITY', headline: 'Story & system', body: 'Reflection is spatial; the sentence reads normally.', meta: 'Paired roles' } },
  { title: 'Oldstyle Numerals', concept: 'micro-typography', level: 'Beginner', fontId: 'Lora', weight: 600, direction: 'straight', why: 'Proportional oldstyle figures blend into running text with less visual interruption than lining numerals.', surface: 'paper', span: '6', composition: { kind: 'tabular', kicker: 'TEXT FIGURES', headline: 'A day in 1842', subline: 'chapter 7 · page 39', meta: 'Numerals in prose' } },
  { title: 'Vertical Measure', concept: 'micro-typography', level: 'Intermediate', fontId: 'Space Mono', weight: 400, direction: 'vertical', why: 'A narrow vertical measure reveals where line breaks make units and punctuation harder to scan.', surface: 'ink', span: '5', composition: { kind: 'tabular', kicker: 'MEASURE', headline: '08:14.30', subline: '09:02.18', meta: 'Aligned figures' } },
  { title: 'Circular Folio', concept: 'micro-typography', level: 'Expert', fontId: 'IBM Plex Mono', weight: 600, direction: 'radial', why: 'Radial folios keep short technical values comparable while making the center the clear reference point.', surface: 'paper', span: '5', composition: { kind: 'tabular', kicker: 'FOLIO INDEX', headline: '04 · 08 · 12', subline: '16 · 20 · 24', meta: 'Even intervals' } },
  { title: 'Diagonal Range', concept: 'micro-typography', level: 'Beginner', fontId: 'Source Sans 3', weight: 600, direction: 'diagonal', why: 'True en dashes and aligned figures make a tilted numeric range remain easy to parse.', surface: 'ink', span: '6', composition: { kind: 'hanging', kicker: 'DATE RANGE', headline: '2024–2026', body: 'Use an en dash for a range, with no surrounding spaces.', meta: 'Range punctuation' } },
  { title: 'Open Margin Notes', concept: 'micro-typography', level: 'Intermediate', fontId: 'Roboto Slab', weight: 400, direction: 'free', why: 'Free margin notes give punctuation room and keep annotations separate from the main reading line.', surface: 'paper', span: '7', composition: { kind: 'hanging', kicker: 'MARGIN NOTE', headline: '“Small details matter.”', body: 'Keep the quote mark optically outside the text edge.', meta: 'Hanging punctuation' } },
  { title: 'Paired Folios', concept: 'micro-typography', level: 'Expert', fontId: 'Space Mono', weight: 700, direction: 'mirror', why: 'Mirrored folio placement balances page edges while each numeral remains in its normal orientation.', surface: 'ink', span: '5', composition: { kind: 'tabular', kicker: 'LEFT PAGE / RIGHT PAGE', headline: '09          10', subline: 'Even page rhythm', meta: 'Folio alignment' } },
  { title: 'Headline & Deck', concept: 'hierarchy', level: 'Beginner', fontId: 'Libre Baskerville', weight: 700, direction: 'diagonal', why: 'The headline carries the first read and a lighter deck gives context without adding another competing tier.', surface: 'paper', span: '6', composition: { kind: 'scale', kicker: 'LEAD / DECK', headline: 'Begin with the idea', subline: 'A short deck explains what the headline promises.', meta: 'Two-level hierarchy' } },
  { title: 'Caption as Anchor', concept: 'hierarchy', level: 'Expert', fontId: 'Source Sans 3', weight: 600, direction: 'free', why: 'A consistently placed caption anchors a loose composition and gives secondary information a dependable home.', surface: 'ink', span: '7', composition: { kind: 'columns', kicker: 'FIGURE 08', headline: 'Make the caption count', body: 'Credit, date, and context can stay quiet and still be easy to find.', meta: 'Editorial anchor' } },
  { title: 'Round Letter Pair', concept: 'kerning', level: 'Beginner', fontId: 'DM Serif Display', weight: 400, direction: 'diagonal', why: 'Rounded forms like O and T create a visual pocket that often needs tighter spacing than side bearings suggest.', surface: 'paper', span: '5', composition: { kind: 'kerning-pair', kicker: 'ROUND / FLAT', headline: 'TO · OT', subline: 'Inspect the white pocket between forms.', meta: 'Optical fit' } },
  { title: 'Punctuation Pairings', concept: 'kerning', level: 'Expert', fontId: 'Inter', weight: 700, direction: 'vertical', why: 'Punctuation needs optical adjustment so the mark feels attached to its word without crowding it.', surface: 'ink', span: '5', composition: { kind: 'hanging', kicker: 'CLOSE THE GAP', headline: '“Really?”', body: 'The closing mark belongs to the word even when its side bearing is generous.', meta: 'Punctuation kerning' } },
  { title: 'Column Measure', concept: 'grid', level: 'Beginner', fontId: 'Work Sans', weight: 500, direction: 'radial', why: 'Repeated measures give each block a clear width and make the surrounding space read as an intentional grid.', surface: 'paper', span: '6', composition: { kind: 'columns', kicker: 'MEASURE / 28 CH', headline: 'Width creates rhythm', body: 'Keep columns consistent, then vary their content.', meta: 'Column measure' } },
  { title: 'Asymmetric Folio', concept: 'grid', level: 'Expert', fontId: 'IBM Plex Mono', weight: 600, direction: 'diagonal', why: 'An off-center folio can balance a large title when both align to the same underlying spacing unit.', surface: 'ink', span: '6', composition: { kind: 'baseline', kicker: 'UNIT / 8 PX', headline: 'Offset with purpose', body: 'A shared unit holds asymmetric parts together.', meta: 'Modular alignment' } },
  { title: 'Small Size Contrast', concept: 'contrast', level: 'Beginner', fontId: 'Inter', weight: 600, direction: 'radial', why: 'At small sizes, moderate weight contrast preserves counters and avoids losing fine strokes.', surface: 'paper', span: '5', composition: { kind: 'contrast-glyph', kicker: 'TEXT SIZE / 14 PX', headline: 'Clear at a glance', subline: 'Prefer sturdy details in small settings.', meta: 'Contrast for reading' } },
  { title: 'Serif on Screen', concept: 'contrast', level: 'Expert', fontId: 'Lora', weight: 600, direction: 'vertical', why: 'A robust text serif keeps its contrast readable in a narrow digital column with comfortable leading.', surface: 'ink', span: '5', composition: { kind: 'contrast-glyph', kicker: 'SCREEN / TEXT', headline: 'Read with ease', subline: 'Open forms and measured leading help.', meta: 'Screen contrast' } },
  { title: 'Display & Data', concept: 'pairing', level: 'Beginner', fontId: 'DM Serif Display', weight: 400, direction: 'free', why: 'An expressive display face and a monospaced data voice make title and measurement easy to distinguish.', surface: 'paper', span: '7', composition: { kind: 'pairing-technical', kicker: 'DISPLAY + MONO', headline: 'Collected forms', body: 'PLATE 03 · 24 CM · EDITION 2', meta: 'Expressive / exact' } },
  { title: 'Quiet Sans Pair', concept: 'pairing', level: 'Expert', fontId: 'Source Sans 3', weight: 600, direction: 'radial', why: 'Two restrained sans weights can create a clear pairing through role and scale instead of unrelated styles.', surface: 'ink', span: '6', composition: { kind: 'pairing-technical', kicker: 'SOURCE SANS 3', headline: 'One family, two jobs', body: 'TITLE 600 · DETAIL 400', meta: 'Related voices' } },
  { title: 'Ellipsis Pause', concept: 'micro-typography', level: 'Beginner', fontId: 'Roboto Slab', weight: 400, direction: 'radial', why: 'A single ellipsis glyph creates a consistent pause and avoids uneven spacing from three full stops.', surface: 'paper', span: '5', composition: { kind: 'hanging', kicker: 'PAUSE MARK', headline: 'And then…', body: 'Use the ellipsis character as one typographic unit.', meta: 'Punctuation detail' } },
  { title: 'Unit Spacing', concept: 'micro-typography', level: 'Expert', fontId: 'Space Mono', weight: 700, direction: 'free', why: 'A nonbreaking space keeps a value and its unit together when a line wraps.', surface: 'ink', span: '6', composition: { kind: 'tabular', kicker: 'VALUE + UNIT', headline: '24 kg · 18 cm', body: 'Keep each number with its unit as one reading group.', meta: 'Line break control' } },
];

const DIRECTION_CYCLE: readonly DirectionMode[] = ['straight', 'vertical', 'radial', 'diagonal', 'free', 'mirror'];

function makeStudioPreset(specimen: Pick<Specimen, 'fontId' | 'weight' | 'composition' | 'direction' | 'title'>): StudioLaunchPreset {
  return {
    side: 'en',
    label: specimen.title,
    text: specimen.composition.headline,
    font: specimen.fontId,
    weight: specimen.weight,
    size: 64,
    tracking: 0,
    leading: 1.15,
    align: 'center',
    casing: 'none',
    guides: false,
    direction: specimen.direction,
  };
}

const originalsWithLaunch: readonly Specimen[] = ORIGINAL_SPECIMENS.map((specimen, index) => {
  const direction = DIRECTION_CYCLE[index % DIRECTION_CYCLE.length];
  return { ...specimen, direction, studioPreset: makeStudioPreset({ ...specimen, direction }) };
});

const extrasWithIds: readonly Specimen[] = EXTRA_SPECIMENS.map((specimen, index) => {
  const idNumber = String(index + 13).padStart(2, '0');
  const full: Specimen = {
    ...specimen,
    id: `specimen-${idNumber}`,
    number: idNumber,
    creditName: `${specimen.fontId} · Google Fonts`,
    creditUrl: catalogUrl(specimen.fontId),
  };
  return { ...full, studioPreset: makeStudioPreset(full) };
});

export const SPECIMENS: readonly Specimen[] = [...originalsWithLaunch, ...extrasWithIds];

export const READING_RAIL: readonly ReadingLink[] = [
  {
    id: 'typewolf-google-fonts',
    source: 'Typewolf',
    title: 'The 40 Best Google Fonts',
    url: 'https://www.typewolf.com/google-fonts',
    note: 'Curated open-source faces evaluated for real editorial and web pairing.',
  },
  {
    id: 'typewolf-inter',
    source: 'Typewolf',
    title: 'Inter Combinations & Specimens',
    url: 'https://www.typewolf.com/inter',
    note: 'Live sites pairing Inter with serifs and monospaced accents.',
  },
  {
    id: 'typewolf-playfair',
    source: 'Typewolf',
    title: 'Playfair Display in Practice',
    url: 'https://www.typewolf.com/playfair-display',
    note: 'Examples of high-contrast display serifs in contemporary layouts.',
  },
  {
    id: 'fontsinuse-editorial',
    source: 'Fonts In Use',
    title: 'Editorial Typography Archive',
    url: 'https://fontsinuse.com/search?terms=editorial',
    note: 'Documented print and digital editorial compositions with full typeface credits.',
  },
  {
    id: 'fontsinuse-specimen',
    source: 'Fonts In Use',
    title: 'Type Specimen Index',
    url: 'https://fontsinuse.com/search?terms=specimen',
    note: 'Historical and modern foundry specimen sheets cataloged by designer and date.',
  },
];
