const punctuationNames: Record<string, string> = {
  ' ': 'Space', '!': 'Exclamation mark', '"': 'Quotation mark', '#': 'Number sign', '$': 'Dollar sign', '%': 'Percent sign', '&': 'Ampersand', "'": 'Apostrophe', '(': 'Left parenthesis', ')': 'Right parenthesis', '*': 'Asterisk', '+': 'Plus sign', ',': 'Comma', '-': 'Hyphen-minus', '.': 'Full stop', '/': 'Solidus', ':': 'Colon', ';': 'Semicolon', '<': 'Less-than sign', '=': 'Equals sign', '>': 'Greater-than sign', '?': 'Question mark', '@': 'Commercial at', '[': 'Left square bracket', '\\': 'Reverse solidus', ']': 'Right square bracket', '^': 'Circumflex accent', '_': 'Low line', '`': 'Grave accent', '{': 'Left curly bracket', '|': 'Vertical line', '}': 'Right curly bracket', '~': 'Tilde',
};

const arabicNames: Record<string, string> = {
  'ا': 'ألف (Alef)',
  'أ': 'ألف بهمزة فوقها (Alef Hamza Above)',
  'إ': 'ألف بهمزة تحتها (Alef Hamza Below)',
  'آ': 'ألف مدة (Alef Madda)',
  'ب': 'باء (Beh)',
  'ت': 'تاء (Teh)',
  'ث': 'ثاء (Theh)',
  'ج': 'جيم (Jeem)',
  'ح': 'حاء (Hah)',
  'خ': 'خاء (Khah)',
  'د': 'دال (Dal)',
  'ذ': 'ذال (Thal)',
  'ر': 'راء (Reh)',
  'ز': 'زاي (Zain)',
  'س': 'سين (Seen)',
  'ش': 'شين (Sheen)',
  'ص': 'صاد (Sad)',
  'ض': 'ضاد (Dad)',
  'ط': 'طاء (Tah)',
  'ظ': 'ظاء (Zah)',
  'ع': 'عين (Ain)',
  'غ': 'غين (Ghain)',
  'ف': 'فاء (Feh)',
  'ق': 'قاف (Qaf)',
  'ك': 'كاف (Kaf)',
  'ل': 'لام (Lam)',
  'م': 'ميم (Meem)',
  'ن': 'نون (Noon)',
  'ه': 'هاء (Heh)',
  'و': 'واو (Waw)',
  'ي': 'ياء (Yeh)',
  'ة': 'تاء مربوطة (Teh Marbuta)',
  'ى': 'ألف مقصورة (Alef Maksura)',
  'ء': 'همزة (Hamza)',
  'ؤ': 'همزة على واو (Waw Hamza)',
  'ئ': 'همزة على ياء (Yeh Hamza)',
  'لا': 'لام ألف (Lam-Alef)',
  'لأ': 'لام ألف مهموزة (Lam-Alef Hamza Above)',
  'لإ': 'لام ألف مكسورة (Lam-Alef Hamza Below)',
  'لآ': 'لام ألف ممدودة (Lam-Alef Madda)',
  'ـ': 'كشيدة / تطويل (Kashida / Tatweel)',
  '\u064E': 'فتحة (Fatha)',
  '\u064F': 'ضمة (Damma)',
  '\u0650': 'كسرة (Kasra)',
  '\u0651': 'شدة (Shadda)',
  '\u0652': 'سكون (Sukun)',
  '\u064B': 'تنوين فتح (Fathatan)',
  '\u064C': 'تنوين ضم (Dammatan)',
  '\u064D': 'تنوين كسر (Kasratan)',
  '\u0670': 'ألف خنجرية (Superscript Alef)',
  '،': 'فاصلة عربية (Arabic Comma)',
  '؛': 'فاصلة منقوطة (Arabic Semicolon)',
  '؟': 'علامة استفهام (Arabic Question Mark)',
};

export const glyphs = Array.from({ length: 95 }, (_, index) => String.fromCharCode(index + 32));

export const arabicGlyphs: readonly string[] = [
  'ا', 'أ', 'إ', 'آ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ',
  'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ',
  'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و',
  'ي', 'ة', 'ى', 'ء', 'ؤ', 'ئ',
  'لا', 'لأ', 'لإ', 'لآ', 'ـ',
  '\u064E', '\u064F', '\u0650', '\u0651', '\u0652', '\u064B', '\u064C', '\u064D', '\u0670',
  '،', '؛', '؟',
];

export function arabicGlyphName(glyph: string): string {
  return arabicNames[glyph] || punctuationNames[glyph] || 'حرف عربي';
}

export function glyphName(glyph: string): string {
  if (arabicNames[glyph]) return arabicNames[glyph];
  if (glyph === ' ') return 'Space';
  if (/^[A-Z]$/.test(glyph)) return `Latin capital letter ${glyph}`;
  if (/^[a-z]$/.test(glyph)) return `Latin small letter ${glyph}`;
  if (/^[0-9]$/.test(glyph)) return ['Digit zero', 'Digit one', 'Digit two', 'Digit three', 'Digit four', 'Digit five', 'Digit six', 'Digit seven', 'Digit eight', 'Digit nine'][Number(glyph)];
  return punctuationNames[glyph] || 'Character';
}
