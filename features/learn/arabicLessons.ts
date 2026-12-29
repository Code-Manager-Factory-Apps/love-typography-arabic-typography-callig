import type { StudioLaunchPreset } from '../../shared/side';
import type { Level } from '../../shared/storage';

export type ArabicReference = { title: string; authorOrSource: string; url: string };
export type ArabicDiagram = {
  kind: string;
  caption: string;
  items: { label: string; sample: string; fontId: string; weight?: number; note?: string }[];
};
export type ArabicLesson = {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  level: Level;
  fontId: string;
  weight: number;
  body: string;
  diagram: ArabicDiagram;
  tryPreset: StudioLaunchPreset;
  drill: {
    prompt: string;
    variants: { sample: string; fontId: string; weight?: number; style?: Record<string, string>; label: string }[];
    answer: number;
    why: string;
  };
  quiz: { prompt: string; options: string[]; answer: number; why: string };
  references: ArabicReference[];
};

const baseRefs = {
  calligraphy: {
    title: 'الخط العربي: تاريخه وفنونه',
    authorOrSource: 'ويكيبيديا الإنجليزية (Wikipedia) — مقالة الخط العربي',
    url: 'https://en.wikipedia.org/wiki/Arabic_calligraphy',
  },
  script: {
    title: 'الخط العربي',
    authorOrSource: 'ويكيبيديا العربية، مدخل الخط العربي',
    url: 'https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%AE%D8%B7_%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A',
  },
  commons: {
    title: 'نماذج الخط العربي',
    authorOrSource: 'ويكيميديا كومنز، تصنيف الخط العربي',
    url: 'https://commons.wikimedia.org/wiki/Category:Arabic_calligraphy',
  },
  rules: {
    title: 'قواعد الخط العربي',
    authorOrSource: 'هاشم محمد البغدادي؛ توثيق سيرة الخطاط ومؤلفاته',
    url: 'https://www.ispmd.org/library/articles-ar/penshiment-hahim/',
  },
  mizaan: {
    title: 'ميزان الخط العربي: خط الثلث، الجزء الأول',
    authorOrSource: 'فهرس دار الكتب والوثائق العراقية، سجل ببليوغرافي',
    url: 'https://www.iraqnla.gov.iq/opac/fullrecr.php?hl=ara&nid=42416',
  },
};

const preset = (font: string, text: string, direction: StudioLaunchPreset['direction'], label: string, extra: StudioLaunchPreset = {}): StudioLaunchPreset => ({
  text, font, weight: 500, size: 72, tracking: 0, leading: 1.35, align: 'center', casing: 'none', guides: true,
  direction, rtl: true, side: 'ar', label, ...extra,
});

const drill = (prompt: string, right: string, why: string, fontId: string, wrong: string): ArabicLesson['drill'] => ({
  prompt,
  variants: [
    { sample: right, fontId, weight: 500, label: 'الاختيار الموافق للقاعدة' },
    { sample: wrong, fontId, weight: 500, label: 'معالجة لا توافق القاعدة' },
  ],
  answer: 0,
  why,
});

export const ARABIC_LESSONS: readonly ArabicLesson[] = [
  {
    id: 'ar-aqsam', number: '٠١', title: 'أقسام الخط العربي', subtitle: 'أقلام تتغير وظائفها مع شكل الحرف', level: 'Beginner', fontId: 'Amiri', weight: 500,
    body: 'تتعدد أقلام العربية بحسب بناء الحرف ومقامه: النسخ واضح للقراءة والكتب، والثلث جليل واسع التشكيل للواجهات واللوحات، والكوفي يميل إلى انتظام هندسي يناسب العمارة والزخرفة. ويضم التقليد أيضًا الديواني والديواني الجلي، والرقعة السريعة، والمحقق والريحان والتوقيع. ليست الأسماء قوالب جامدة؛ فاليد والنسخة والزمن تؤثر في الهيئة.',
    diagram: { kind: 'style-comparison', caption: 'تتبدل هيئة الكلمة حين تتبدل وظيفة القلم', items: [
      { label: 'نسخ', sample: 'العلم نور', fontId: 'Amiri', note: 'قراءة متصلة' }, { label: 'كوفي', sample: 'العلم نور', fontId: 'Reem Kufi', note: 'بناء هندسي' },
      { label: 'ثلث', sample: 'العلم نور', fontId: 'Aref Ruqaa', note: 'امتداد وتشكيل' }, { label: 'رقعة', sample: 'العلم نور', fontId: 'Cairo', note: 'اقتصاد وسرعة' },
    ] },
    tryPreset: preset('Amiri', 'الخط العربي', 'straight', 'نسخ على السطر', { guides: true }),
    drill: drill('أي وصف يلائم خط النسخ؟', 'كتاب واضح', 'النسخ يوازن بين وضوح القراءة وتماسك السطر، لذلك شاع في الكتب.', 'Amiri', 'زخرفة هندسية'),
    quiz: { prompt: 'أي خط ارتبط غالبًا بالكتابة اليومية السريعة؟', options: ['الرقعة', 'الثلث', 'الديواني الجلي'], answer: 0, why: 'اختصر خط الرقعة أشكالًا كثيرة ليسهل استعماله اليومي.' },
    references: [baseRefs.calligraphy, baseRefs.rules],
  },
  {
    id: 'ar-nasha', number: '٠٢', title: 'نشأة الكتابة العربية', subtitle: 'من أصول كتابية أقدم إلى نظام مقروء', level: 'Beginner', fontId: 'Noto Naskh Arabic', weight: 500,
    body: 'تطورت الكتابة العربية ضمن تاريخ أبجديات المنطقة، وترتبط نشأتها القريبة بالكتابة النبطية الآرامية. في الرسم المبكر تشابهت هياكل حروف كثيرة؛ ثم ساعد الإعجام، أي النقط الفارقة بين الحروف، والشكل، أي علامات الحركات، على ضبط القراءة. وتروي تقاليد الخط انتقال مراكز الكتابة من الحجاز إلى الكوفة وغيرها، مع تنوع الأيدي والاستعمالات.',
    diagram: { kind: 'script-timeline', caption: 'تمييز الحروف أضاف طبقات من العلامات إلى الرسم', items: [
      { label: 'الرسم', sample: 'ب ت ث', fontId: 'Noto Naskh Arabic', note: 'هيكل الحرف' }, { label: 'الإعجام', sample: 'ب ت ث', fontId: 'Noto Naskh Arabic', note: 'نقط التمييز' },
      { label: 'الشكل', sample: 'بِ تَ ثُ', fontId: 'Noto Naskh Arabic', note: 'ضبط الصوت' },
    ] },
    tryPreset: preset('Noto Naskh Arabic', 'بِسْمِ اللَّهِ', 'straight', 'الرسم والنقط', { weight: 400 }),
    drill: drill('ما وظيفة الإعجام؟', 'ب ت ث', 'النقط تميز هياكل الحروف المتقاربة، مثل الباء والتاء والثاء.', 'Noto Naskh Arabic', 'ا ب ج'),
    quiz: { prompt: 'ما المقصود بالشكل في الكتابة العربية؟', options: ['علامات الحركات لضبط القراءة', 'إطار الصفحة', 'نوع الورق'], answer: 0, why: 'الفتحة والضمة والكسرة ونحوها علامات صوتية تضبط النطق والقراءة.' },
    references: [baseRefs.script, baseRefs.calligraphy],
  },
  {
    id: 'ar-naskh', number: '٠٣', title: 'خط النسخ', subtitle: 'وضوح الحرف واتساق السطر', level: 'Beginner', fontId: 'Amiri', weight: 500,
    body: 'سُمّي النسخ لارتباطه بنسخ الكتب، وصار من أشهر أقلام المصاحف والكتب. تقوم جماليته على تناسب أجزاء الحرف، وثبات مقروء فوق السطر، وعناية دقيقة بالنقط والحركات. ومن أشهر نماذجه المخطوطة مصحف ابن البوّاب المؤرخ سنة ٣٩١هـ (المحفوظ في مكتبة تشستر بيتي بدبلن)، ومصاحف ياقوت المستعصمي في القرن السابع الهجري، ومصحف الشيخ حمد الله الأماسي رائد المدرسة العثمانية في النسخ، ثم مطبوعات مطبعة بولاق الأميرية التي استُلهم منها خط «أميري» الرقمي. تقاس النسبة في التعليم التقليدي بوحدات مستمدة من عرض النقطة، لكن تطبيقها يختلف باختلاف القلم والحرف والمدرسة. لا يعني انتظام النسخ جمودًا؛ فالإيقاع بين الحروف والكلمات يمنح الصفحة حيويتها.',
    diagram: { kind: 'baseline-ratio', caption: 'راقب استقرار الحروف وتوازن المسافات على السطر', items: [
      { label: 'السطر', sample: 'نقرأُ في كتابٍ', fontId: 'Amiri', note: 'مرساة القراءة' }, { label: 'النسبة', sample: 'ن س خ', fontId: 'Amiri', note: 'علاقة أجزاء الحرف' },
      { label: 'الضبط', sample: 'نَسْخٌ', fontId: 'Amiri', note: 'نقط وحركات' },
    ] },
    tryPreset: preset('Amiri', 'خط النسخ', 'straight', 'نسخ وخط أساس', { weight: 500, guides: true }),
    drill: drill('أي عينة تخدم قراءة نص طويل؟', 'كتاب واضح', 'الوضوح وتماسك السطر من أهم ما يجعل النسخ مناسبًا للنصوص الممتدة.', 'Amiri', 'تكوين متشابك'),
    quiz: { prompt: 'ما العنصر الذي يضبط علاقة أجزاء الحرف في درس النسخ؟', options: ['النسبة', 'لون الورق', 'اتجاه الصفحة'], answer: 0, why: 'النسبة تقيس علاقات أجزاء الحرف، وفي التعليم التقليدي تستعمل النقطة وحدةً مرجعية.' },
    references: [baseRefs.rules, { title: 'ابن البوّاب ومصحف تشستر بيتي', authorOrSource: 'ويكيبيديا الإنجليزية (Wikipedia) — سيرة ابن البوّاب', url: 'https://en.wikipedia.org/wiki/Ibn_al-Bawwab' }, { title: 'Amiri', authorOrSource: 'Google Fonts، عائلة خط أميري', url: 'https://fonts.google.com/specimen/Amiri' }],
  },
  {
    id: 'ar-kufi', number: '٠٤', title: 'خط الكوفي', subtitle: 'هندسة الحرف في الصفحة والعمارة', level: 'Intermediate', fontId: 'Reem Kufi', weight: 500,
    body: 'تُظهر أشكال الكوفي المبكرة ميلًا إلى الحروف الواضحة والزوايا، ثم ظهرت تنويعات كثيرة، منها الكوفي الهندسي والمربّع الذي يبني الكلمة من مسارات مستقيمة وزوايا. جعل هذا البناء الخط ملائمًا للتكوينات المعمارية والزخارف، لكنه قد يقلل سهولة القراءة إذا تعقدت الشبكة. نماذج المصاحف المبكرة المنسوبة إلى الكوفي تختلف فيما بينها، ولا يصح اختزالها في شكل واحد.',
    diagram: { kind: 'geometric-tower', caption: 'تتراكم الكتل وتنتظم حول محور رأسي', items: [
      { label: 'مربع', sample: 'كُتِبَ', fontId: 'Reem Kufi', note: 'زوايا ومسارات' }, { label: 'رأسي', sample: 'نور', fontId: 'Reem Kufi', note: 'تكديس عمودي' },
      { label: 'شبكة', sample: 'سلام', fontId: 'Reem Kufi', note: 'تكرار مضبوط' },
    ] },
    tryPreset: preset('Reem Kufi', 'نور', 'vertical', 'كوفي عمودي', { weight: 600, size: 76 }),
    drill: drill('أي مبدأ يصف الكوفي المربع؟', 'شبكة من زوايا', 'الكوفي المربع يعيد بناء الحروف ضمن مسارات هندسية وزوايا.', 'Reem Kufi', 'ميل حر متتابع'),
    quiz: { prompt: 'لماذا يناسب الكوفي بعض الواجهات المعمارية؟', options: ['لإمكان تنظيمه في كتل وشبكات هندسية', 'لأنه لا يحتوي حروفًا', 'لأنه خط لاتيني'], answer: 0, why: 'الزوايا والمسارات المستقيمة تسمح بتركيب الكلمة في مساحات معمارية.' },
    references: [baseRefs.calligraphy, { title: 'Reem Kufi', authorOrSource: 'Google Fonts، عائلة خط ريم كوفي', url: 'https://fonts.google.com/specimen/Reem+Kufi' }],
  },
  {
    id: 'ar-thuluth', number: '٠٥', title: 'خط الثلث', subtitle: 'قلم جليل يوسّع مجال التشكيل', level: 'Intermediate', fontId: 'Aref Ruqaa', weight: 700,
    body: 'يمتاز الثلث بحروف طويلة ومنحنيات واسعة وتداخلات محسوبة؛ لذلك يمنح اللوحة حضورًا قويًا، لكنه يحتاج إلى تمرس في ضبط العلاقات والحركات. يستثمر الخطاط الفراغ كما يستثمر الحرف، فيمدّ بعض السيقان ويوازن الانحناءات ليجمع النص في تكوين. النسخ والثلث يشتركان في قواعد القلم والنسبة، لكن الثلث أكثر ميلًا إلى التركيب الزخرفي، بينما يخدم النسخ القراءة المتصلة.',
    diagram: { kind: 'sweeping-arc', caption: 'امتداد الحروف والفراغات يصنعان حركة التكوين', items: [
      { label: 'امتداد', sample: 'سلام', fontId: 'Aref Ruqaa', weight: 700 }, { label: 'انحناء', sample: 'جمال', fontId: 'Amiri', weight: 700 },
      { label: 'توازن', sample: 'نور', fontId: 'Aref Ruqaa', weight: 700 },
    ] },
    tryPreset: preset('Amiri', 'جمال الخط', 'radial', 'ثلث بتكوين قوسي', { weight: 700, size: 78 }),
    drill: drill('أي معالجة أقرب إلى وظيفة لوحة ثلث؟', 'تكوين واسع', 'الثلث يسمح بامتداد وتشكيل بصري قوي، مع ضرورة إبقاء الحروف مقروءة.', 'Amiri', 'سطر يومي مقتصد'),
    quiz: { prompt: 'ما الفرق العام بين النسخ والثلث؟', options: ['النسخ أوضح للنص المتصل والثلث أوسع تركيبًا', 'الثلث بلا قواعد', 'النسخ لا يكتب العربية'], answer: 0, why: 'كلاهما له قواعد، لكن النسخ يرتبط أكثر بوضوح النص والثلث بالتكوينات الجليلة.' },
    references: [baseRefs.mizaan, { title: 'Aref Ruqaa', authorOrSource: 'Google Fonts، عائلة خط عارف رقعة', url: 'https://fonts.google.com/specimen/Aref+Ruqaa' }],
  },
  {
    id: 'ar-diwani', number: '٠٦', title: 'الديواني والديواني الجلي', subtitle: 'من ديوان الدولة إلى التكوين المزخرف', level: 'Intermediate', fontId: 'Aref Ruqaa', weight: 500,
    body: 'نشأ الديواني في البيئة العثمانية وارتبط بدواوين الدولة ومراسلاتها. تتقارب حروفه وتلتف خطوطه، وقد تتراكب الكلمات لتصنع سطحًا متماسكًا؛ أما الديواني الجلي فيزيد كثافة الزخرفة والعلامات المحيطة. يتطلب هذا القلم توازنًا بين الإخفاء والإظهار: لا ينبغي أن يبتلع التداخل بنية الكلمة أو يجعل النص مستحيل القراءة.',
    diagram: { kind: 'diagonal-cascade', caption: 'تتداخل الأسطر مع بقاء اتجاه القراءة مفهومًا', items: [
      { label: 'ديواني', sample: 'سلام', fontId: 'Aref Ruqaa', note: 'انسياب متصل' }, { label: 'تراكب', sample: 'سلامٌ عليكم', fontId: 'Aref Ruqaa', note: 'ازدواج محسوب' },
      { label: 'جلي', sample: 'محبة', fontId: 'Amiri', note: 'زخرفة أكثف' },
    ] },
    tryPreset: preset('Aref Ruqaa', 'سلامٌ ومحبة', 'diagonal', 'ديواني متدرج', { weight: 600, size: 72 }),
    drill: drill('ما الذي يميز الديواني الجلي عادة؟', 'كثافة الزخرفة', 'يزيد الجلي الزخارف والعلامات ويكثف التكوين مقارنة بالديواني.', 'Aref Ruqaa', 'حروف منفصلة على شبكة'),
    quiz: { prompt: 'في أي سياق تاريخي اشتهر الديواني؟', options: ['المراسلات والدواوين العثمانية', 'الطباعة اللاتينية فقط', 'الكتابة المسمارية'], answer: 0, why: 'ارتبط الديواني بالكتابة الإدارية ومراسلات الدولة العثمانية.' },
    references: [baseRefs.calligraphy, { title: 'Aref Ruqaa', authorOrSource: 'Google Fonts، عائلة خط عارف رقعة', url: 'https://fonts.google.com/specimen/Aref+Ruqaa' }],
  },
  {
    id: 'ar-ruqaa', number: '٠٧', title: 'خط الرقعة', subtitle: 'اقتصاد الحركة وسرعة الكتابة', level: 'Beginner', fontId: 'Cairo', weight: 500,
    body: 'الرقعة قلم عملي شائع في الكتابة اليومية والتعليم، وتقوم هيئته على اختصار الحركة وسرعة إنجاز الحروف. تميل أشكاله إلى بساطة واضحة، وتستقر كلمات كثيرة قريبًا من السطر مع نزول بعض الأجزاء بحسب الحرف والاتصال. لا يعني الاختصار إهمال المقروئية؛ فالمسافات والنقط واتصال الحروف تظل ضرورية لتمييز الكلمات.',
    diagram: { kind: 'stroke-economy', caption: 'تقليل الحركة يحفظ إيقاع الكتابة اليومية', items: [
      { label: 'مقتصد', sample: 'كتابة سريعة', fontId: 'Cairo', note: 'حركة مختصرة' }, { label: 'متصل', sample: 'خط الرقعة', fontId: 'Cairo', note: 'إيقاع الكلمة' },
      { label: 'مقروء', sample: 'قلم وحبر', fontId: 'Noto Naskh Arabic', note: 'نقط واضحة' },
    ] },
    tryPreset: preset('Cairo', 'خط الرقعة', 'free', 'رقعة بحركة حرة', { weight: 500 }),
    drill: drill('ما المبدأ العملي الأبرز في الرقعة؟', 'سرعة مع اختصار', 'تختصر الرقعة حركة القلم لتناسب الكتابة اليومية السريعة.', 'Cairo', 'تشكيل بطيء شديد الزخرفة'),
    quiz: { prompt: 'ما الذي يجعل الرقعة مناسبة للملاحظات اليومية؟', options: ['اختصار الحركة وسرعة الكتابة', 'الحاجة إلى شبكة حجرية', 'امتداد الحروف لمسافات طويلة دائمًا'], answer: 0, why: 'اقتصاد الحركة يجعل كتابة الرقعة أسرع في الاستعمال المعتاد.' },
    references: [baseRefs.rules, { title: 'Cairo', authorOrSource: 'Google Fonts، عائلة خط القاهرة', url: 'https://fonts.google.com/specimen/Cairo' }],
  },
  {
    id: 'ar-muhaqqaq', number: '٠٨', title: 'المحقق والريحان والتوقيع', subtitle: 'أقلام دقيقة ضمن تراث الخطاطين', level: 'Expert', fontId: 'Noto Naskh Arabic', weight: 500,
    body: 'تذكر كتب الخط أقلامًا متعددة، منها المحقق والريحان والتوقيع، إلى جانب النسخ والثلث والرقاع. تنسب روايات تاريخية تطوير قواعد الأقلام إلى ابن مقلة، وتذكر أثر ابن البواب وياقوت المستعصمي في صقل تقاليدها؛ أما نسبة كل قلم إلى يد واحدة فتبسيط لا يوافق تاريخًا طويلًا من التلقي والتطوير. تميز هذه الأقلام فروق في الحجم والدقة والاستعمال، وتظهر في نسخ الكتب والمصاحف والمراسلات.',
    diagram: { kind: 'pen-scale', caption: 'تتغير الدقة والحجم مع بقاء صلة الأقلام بعضها ببعض', items: [
      { label: 'محقق', sample: 'كتاب', fontId: 'Noto Naskh Arabic', note: 'قلم كبير مضبوط' }, { label: 'ريحان', sample: 'ريحان', fontId: 'Amiri', note: 'أدق وألطف' },
      { label: 'توقيع', sample: 'توقيع', fontId: 'Noto Naskh Arabic', note: 'للمراسلات' },
    ] },
    tryPreset: preset('Noto Naskh Arabic', 'المحقق والريحان', 'straight', 'أقلام متناسبة', { weight: 500, size: 68 }),
    drill: drill('أي عبارة تصف تاريخ الأقلام بأمانة؟', 'تقاليد تطورت عبر أجيال', 'نشأت قواعد الأقلام ضمن تراكم تاريخي؛ ولا تختزل في مخترع واحد.', 'Noto Naskh Arabic', 'قلم واحد اخترع كل الخطوط'),
    quiz: { prompt: 'ما العلاقة الأدق بين ابن مقلة وابن البواب وياقوت؟', options: ['أسماء بارزة في تطوير تقاليد الخط', 'مصممو خطوط رقمية حديثة', 'مؤلفو قواعد الطباعة الأوروبية'], answer: 0, why: 'ترتبط أسماؤهم تاريخيًا بتطوير قواعد الخط وممارسته، ضمن تقليد ممتد.' },
    references: [baseRefs.rules, baseRefs.calligraphy],
  },
  {
    id: 'ar-huruf', number: '٠٩', title: 'الحروف المفردة والمركبة', subtitle: 'من شكل الحرف إلى اتصال الكلمة', level: 'Intermediate', fontId: 'Noto Naskh Arabic', weight: 500,
    body: 'يتغير شكل الحرف العربي بحسب موقعه مفردًا أو أولًا أو وسطًا أو آخرًا، وبحسب الحرف المجاور. بعض الحروف لا تتصل بما بعدها في اتجاه الكتابة، فينقطع الوصل بعدها. ولام ألف تركيب بصري وكتابي معروف، تتجاور فيه اللام والألف في صورة واحدة. تنزل أجزاء من حروف مثل ج وح وخ وبعض ذيولها عن السطر؛ لذا تحتاج النسبة إلى النظر للحرف واتصاله والفراغ حوله معًا.',
    diagram: { kind: 'joining-forms', caption: 'تتبدل صورة الحرف مع الموقع والاتصال', items: [
      { label: 'مفرد', sample: 'ع', fontId: 'Noto Naskh Arabic' }, { label: 'متصل', sample: 'عـ ـعـ ـع', fontId: 'Noto Naskh Arabic' },
      { label: 'لام ألف', sample: 'لا', fontId: 'Amiri', note: 'تركيب حرفي' }, { label: 'نازل', sample: 'ج ح خ', fontId: 'Noto Naskh Arabic', note: 'امتداد تحت السطر' },
    ] },
    tryPreset: preset('Noto Naskh Arabic', 'لا  عـ ـعـ ـع', 'straight', 'اتصالات الحروف', { weight: 500, size: 74 }),
    drill: drill('أي عينة تعرض تركيب لام ألف؟', 'لا', 'لام ألف تركيب معروف لحرفي اللام والألف، ويظهر كوحدة متصلة في كثير من الخطوط.', 'Noto Naskh Arabic', 'لم'),
    quiz: { prompt: 'لماذا تتعدد صور الحرف العربي؟', options: ['لأن شكله يتأثر بموقعه واتصاله', 'لأن كل كلمة تكتب بلغة مختلفة', 'لأن الحروف لا تتصل'], answer: 0, why: 'تتغير هيئة الحروف بحسب موقعها في الكلمة والحروف التي تتصل بها.' },
    references: [baseRefs.script, baseRefs.rules],
  },
  {
    id: 'ar-tibaah', number: '١٠', title: 'الطباعة العربية الحديثة', subtitle: 'من المطبعة إلى الخط الرقمي', level: 'Intermediate', fontId: 'Noto Naskh Arabic', weight: 500,
    body: 'مرت الطباعة العربية بتحولات من الطباعة الحجرية وتقنيات الصف إلى التنضيد الرقمي. في الخط الرقمي لا يكفي رسم الحروف منفردة؛ يجب أن يبدل نظام التشكيل صور الحرف بحسب السياق، ويضع الحركات، ويعالج اللام ألف والكشيدة واتجاه الكتابة. وتظل تحديات العرض والارتفاع، توازن السطر، وتصادم العلامات قائمة، خصوصًا عند تغيير حجم الخط أو جمع نص عربي مع نص لاتيني.',
    diagram: { kind: 'type-evolution', caption: 'يربط الخط الرقمي بين أشكال الحرف وقواعد التشكيل', items: [
      { label: 'صف', sample: 'كتاب', fontId: 'Noto Naskh Arabic', note: 'حرف وسياق' }, { label: 'تشكيل', sample: 'كِتابٌ', fontId: 'Noto Naskh Arabic', note: 'مواضع الحركات' },
      { label: 'رقمي', sample: 'لا  ى  ة', fontId: 'Noto Naskh Arabic', note: 'وصل واتجاه' },
    ] },
    tryPreset: preset('Noto Naskh Arabic', 'الطباعة العربية', 'straight', 'تنضيد عربي', { weight: 500, size: 72 }),
    drill: drill('ما الذي يحتاجه النص العربي الرقمي إلى جانب رسومات الحروف؟', 'قواعد تشكيل سياقية', 'تتغير أشكال الحروف بحسب اتصالها، وتحتاج العربية إلى ترتيب العلامات واتجاه الكتابة.', 'Noto Naskh Arabic', 'ترتيب الحروف كصور منفصلة'),
    quiz: { prompt: 'ما التحدي الأساسي في تشكيل الحروف الرقمية؟', options: ['اختيار صورة الحرف بحسب السياق ووضع الحركات', 'منع اتصال الحروف', 'حذف اتجاه الكتابة'], answer: 0, why: 'يعتمد النص العربي على صور سياقية واتصالات وعلامات يجب ترتيبها بصريًا.' },
    references: [baseRefs.script, { title: 'Noto Naskh Arabic', authorOrSource: 'Google Fonts، عائلة خط نوتو نسخ عربي', url: 'https://fonts.google.com/specimen/Noto+Naskh+Arabic' }],
  },
];
