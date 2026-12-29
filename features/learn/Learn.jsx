import { canStudy, chooseLevel } from '../../shared/levels.js';
import React, { useEffect, useState } from 'react';
import { lessons } from './lessons.ts';
import { requestUpgrade } from '../../shared/entitlements.ts';
import { LEVELS, finish, isComplete, useProgress } from '../../shared/storage.ts';
import { launchStudio, useSide } from '../../shared/side.ts';
import { ARABIC_LESSONS } from './arabicLessons.ts';
import { loadFont } from '../../shared/fonts.ts';
import './learn.css';

function Specimen({ variant }) {
  if (!variant.supportStyle) return <span className="drill-sample" style={variant.style}>{variant.sample}</span>;
  const [title, support] = variant.sample.split('\n');
  return <span className="drill-sample drill-pair">
    <span style={variant.style}>{title}</span>
    <span style={variant.supportStyle}>{support}</span>
  </span>;
}

export default function Learn({ id }) {
  const side = useSide();
  return side === 'ar' ? <ArabicLearn id={id} /> : <EnglishLearn id={id} />;
}

const AR_LEVELS = [
  { key: 'all', label: 'الكل' },
  { key: 'Beginner', label: 'مبتدئ' },
  { key: 'Intermediate', label: 'متوسط' },
  { key: 'Expert', label: 'متقدم' },
];

function ArabicLearn({ id }) {
  const progress = useProgress();
  const [level, setLevel] = useState('all');
  const [selected, setSelected] = useState(null);
  const [stage, setStage] = useState('drill');
  const [wrongCount, setWrongCount] = useState(0);
  const [drillScore, setDrillScore] = useState(null);
  const [quizScore, setQuizScore] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSelected(null); setStage('drill'); setWrongCount(0); setDrillScore(null);
    setQuizScore(null); setFeedback(''); setSaveError(''); setSaved(false);
  }, [id]);

  const lesson = id ? ARABIC_LESSONS.find((item) => item.id === id) : null;
  const visibleLessons = level === 'all' ? ARABIC_LESSONS : ARABIC_LESSONS.filter((item) => item.level === level);
  const persist = (drill, quiz) => {
    try { finish(lesson.id, drill, quiz); setSaved(true); setSaveError(''); }
    catch (error) { setSaved(false); setSaveError(error instanceof Error ? error.message : 'تعذّر حفظ التقدّم.'); }
  };
  const checkDrill = () => {
    if (selected === null) return;
    if (selected !== lesson.drill.answer) {
      setWrongCount((value) => value + 1); setFeedback('ليست هذه الإجابة؛ قارن العينات وحاول مرة أخرى.'); return;
    }
    setDrillScore(wrongCount === 0 ? 100 : 50); setSelected(null); setWrongCount(0); setStage('quiz'); setFeedback('');
  };
  const checkQuiz = () => {
    if (selected === null) return;
    if (selected !== lesson.quiz.answer) {
      setWrongCount((value) => value + 1); setFeedback('راجع الفكرة ثم اختر إجابة أخرى.'); return;
    }
    const score = wrongCount === 0 ? 100 : 50;
    setQuizScore(score); setSelected(null); setStage('complete'); setFeedback(lesson.quiz.why); persist(drillScore ?? 0, score);
  };

  if (!lesson) return <section id="learn" className="learn-view learn-ar" lang="ar" dir="rtl">
    <header className="learn-masthead"><p className="kicker">تعلّم / ملاحظات ميدانية</p><h1>تعلّم —<br />الخط العربي</h1><p className="learn-intro">عشرة دروس قصيرة في الأقلام العربية وتاريخها. اقرأ، جرّب، ثم تحقّق من فهمك.</p></header>
    <div className="learn-levelbar"><span className="kicker">المستوى</span><div className="learn-levels" role="group" aria-label="اختر مستوى الدروس">
      {AR_LEVELS.map((item) => <button key={item.key} type="button" className="chip" aria-pressed={level === item.key} onClick={() => setLevel(item.key)}>{item.label}</button>)}
    </div></div>
    {id && <p className="learn-error" role="status">لم يُعثر على هذا الدرس. اختر درسًا من القائمة.</p>}
    <div className="learn-list" aria-label="دروس الخط العربي">
      {visibleLessons.map((item) => { const result = progress.results[item.id]; const complete = isComplete(result); return <a className="learn-row" href={`#learn/${item.id}`} key={item.id}>
        <span className={`learn-number${complete ? ' is-done' : ''}`}>{complete ? '✓' : item.number}</span><span className="learn-row-title">{item.title}<small>{complete ? `تدريب ${result.drill} · اختبار ${result.quiz}` : item.subtitle}</small></span><span className="learn-arrow" aria-hidden="true">↙</span>
      </a>; })}
    </div>
  </section>;

  const result = progress.results[lesson.id];
  const retrySave = () => { if (drillScore !== null && quizScore !== null) persist(drillScore, quizScore); };
  return <section id="learn" className="learn-view learn-ar" lang="ar" dir="rtl">
    <header className="lesson-head"><a href="#learn" className="lesson-back">↗ كل الدروس</a><p className="kicker">{AR_LEVELS.find((item) => item.key === lesson.level)?.label} / {lesson.number}</p><h1>{lesson.title}</h1><p className="lesson-subtitle-ar">{lesson.subtitle}</p><p className="lesson-body">{lesson.body}</p></header>
    <ArabicDiagram lesson={lesson} />
    <button type="button" className="btn lesson-try-ar" onClick={() => launchStudio(lesson.tryPreset)}>جرّب في الاستوديو ↙</button>
    <div className="lesson-work"><div className="lesson-progressline"><span className={stage === 'drill' ? 'active' : ''}>٠١ / تدريب</span><i /><span className={stage === 'quiz' ? 'active' : ''}>٠٢ / اختبار</span><i /><span className={stage === 'complete' ? 'active' : ''}>٠٣ / تمّ</span></div>
      {stage === 'drill' && <article className="lesson-card" aria-labelledby="ar-drill-title"><p className="kicker">تدريب تفاعلي</p><h2 id="ar-drill-title">{lesson.drill.prompt}</h2><div className="drill-options ar-drill-options" role="radiogroup" aria-label="اختر عينة">
        {lesson.drill.variants.map((variant, index) => <button type="button" role="radio" aria-checked={selected === index} className={`drill-option${selected === index ? ' selected' : ''}`} key={`${lesson.id}-variant-${index}`} onClick={() => { setSelected(index); setFeedback(''); }}><span className="drill-sample ar-drill-sample" style={{ fontFamily: `"${variant.fontId}", serif`, fontWeight: variant.weight || 500, ...variant.style }}>{variant.sample}</span><span className="drill-label"><span>{variant.label}</span><span className="radio-mark" aria-hidden="true" /></span></button>)}
      </div>{feedback && <p className="lesson-feedback" role="status">{feedback}</p>}<button type="button" className="btn" disabled={selected === null} onClick={checkDrill}>تحقّق من التدريب</button></article>}
      {stage === 'quiz' && <article className="lesson-card" aria-labelledby="ar-quiz-title"><p className="kicker">اختبار قصير / {drillScore} نقطة</p><h2 id="ar-quiz-title">{lesson.quiz.prompt}</h2><div className="quiz-options" role="radiogroup" aria-label="اختر الإجابة">
        {lesson.quiz.options.map((option, index) => <button type="button" role="radio" aria-checked={selected === index} className={`quiz-option${selected === index ? ' selected' : ''}`} key={`${lesson.id}-answer-${index}`} onClick={() => { setSelected(index); setFeedback(''); }}><span className="quiz-index">{['أ', 'ب', 'ج', 'د'][index]}</span><span>{option}</span><span className="radio-mark" aria-hidden="true" /></button>)}
      </div>{feedback && <p className="lesson-feedback" role="status">{feedback}</p>}<button type="button" className="btn" disabled={selected === null} onClick={checkQuiz}>أرسل الإجابة</button></article>}
      {stage === 'complete' && <article className="lesson-card lesson-result" aria-live="polite"><p className="kicker">اكتمل الدرس</p><h2>أحسنت. تابع النظر.</h2><p className="lesson-feedback">{lesson.drill.why}</p><p className="lesson-feedback">{feedback}</p><div className="score-pair"><div><span>التدريب</span><strong>{drillScore}<small> / ١٠٠</small></strong></div><div><span>الاختبار</span><strong>{quizScore}<small> / ١٠٠</small></strong></div></div>{saveError ? <p className="learn-error" role="alert">{saveError} <button type="button" className="text-button" onClick={retrySave}>أعد الحفظ</button></p> : <p className="save-note">{saved ? 'حُفظ التقدّم على هذا الجهاز.' : 'جارٍ حفظ التقدّم…'}</p>}{result && <p className="save-note">أفضل نتيجة محفوظة · التدريب {result.drill} / الاختبار {result.quiz}</p>}<a className="btn" href="#learn">العودة إلى الدروس</a></article>}
    </div>
    <section className="arabic-references" aria-labelledby="ar-references-title"><h2 id="ar-references-title">للقراءة والتحقّق</h2><ul>{lesson.references.map((reference) => <li key={reference.url}><a href={reference.url} target="_blank" rel="noreferrer">{reference.title}</a><span>{reference.authorOrSource}</span></li>)}</ul></section>
  </section>;
}

function ArabicDiagram({ lesson }) {
  useEffect(() => {
    const weights = new Map([[lesson.fontId, lesson.weight]]);
    lesson.diagram.items.forEach((item) => weights.set(item.fontId, item.weight || 500));
    lesson.drill.variants.forEach((item) => weights.set(item.fontId, item.weight || 500));
    weights.forEach((weight, fontId) => { loadFont(fontId, weight).catch(() => undefined); });
  }, [lesson]);
  return <figure className={`arabic-diagram diagram-${lesson.diagram.kind}`} aria-label={lesson.diagram.caption}>
    <div className="arabic-diagram-items">{lesson.diagram.items.map((item, index) => <div className="arabic-diagram-item" key={`${lesson.id}-diagram-${index}`}><span className="diagram-sample" style={{ fontFamily: `"${item.fontId}", serif`, fontWeight: item.weight || 500 }}>{item.sample}</span><strong>{item.label}</strong>{item.note && <small>{item.note}</small>}</div>)}</div><figcaption>{lesson.diagram.caption}</figcaption>
  </figure>;
}

function EnglishLearn({ id }) {
  const progress = useProgress();
  const [selected, setSelected] = useState(null);
  const [stage, setStage] = useState('drill');
  const [wrongCount, setWrongCount] = useState(0);
  const [drillScore, setDrillScore] = useState(null);
  const [quizScore, setQuizScore] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [persistenceError, setPersistenceError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSelected(null);
    setStage('drill');
    setWrongCount(0);
    setDrillScore(null);
    setQuizScore(null);
    setFeedback('');
    setPersistenceError('');
    setSaved(false);
  }, [id]);

  const lesson = id ? lessons.find((item) => item.id === id) : null;
  const listLevel = LEVELS.find((level) => id === level.toLowerCase());
  const requestedLevel = listLevel || progress.level;
  const activeLevel = canStudy(requestedLevel) ? requestedLevel : LEVELS[0];
  const levelLessons = lessons.filter((item) => item.level === activeLevel);

  function switchLevel(level) {
    if (chooseLevel(level, setPersistenceError) && id) window.location.hash = '#learn';
  }

  function persistResults(drill, quiz) {
    try {
      finish(lesson.id, drill, quiz);
      setSaved(true);
      setPersistenceError('');
    } catch (error) {
      setSaved(false);
      setPersistenceError(error instanceof Error ? error.message : 'Progress could not be saved.');
    }
  }

  function checkDrill() {
    if (selected === null) return;
    if (selected !== lesson.drill.answer) {
      setWrongCount((value) => value + 1);
      setFeedback('Not quite. Compare the specimens, then choose again. You can retry this drill.');
      return;
    }
    const score = wrongCount === 0 ? 100 : 50;
    setDrillScore(score);
    setSelected(null);
    setWrongCount(0);
    setStage('quiz');
    setFeedback('');
  }

  function submitQuiz() {
    if (selected === null) return;
    if (selected !== lesson.quiz.answer) {
      setWrongCount((value) => value + 1);
      setFeedback('That answer needs another look. Review the explanation and try once more.');
      return;
    }
    const score = wrongCount === 0 ? 100 : 50;
    setQuizScore(score);
    const finalDrill = drillScore ?? 0;
    setSelected(null);
    setStage('complete');
    setFeedback(lesson.quiz.why);
    persistResults(finalDrill, score);
  }

  function retrySave() {
    if (drillScore !== null && quizScore !== null) persistResults(drillScore, quizScore);
  }

  if (!lesson) {
    return (
      <section id="learn" className="learn-view">
        <header className="learn-masthead">
          <p className="kicker">LEARN / FIELD NOTES</p>
          <h1>Build an eye<br />for type.</h1>
          <p className="learn-intro">Nine short lessons. Look closely, make a choice, and learn what the details do.</p>
        </header>
        <div className="learn-levelbar">
          <span className="kicker">YOUR LEVEL</span>
          <div className="learn-levels" role="group" aria-label="Choose lesson level">
            {LEVELS.map((level) => <button key={level} type="button" className="chip" aria-pressed={activeLevel === level} onClick={() => switchLevel(level)}>{level}</button>)}
          </div>
        </div>
        {persistenceError && <p className="learn-error" role="alert">{persistenceError}</p>}
        {id && !listLevel && <p className="learn-error" role="status">That lesson link was not found. Choose a lesson from this level.</p>}
        <div className="learn-list" aria-label={`${activeLevel} lessons`}>
          {levelLessons.map((item, index) => {
            const result = progress.results[item.id];
            const complete = isComplete(result);
            return <a className="learn-row" href={`#learn/${item.id}`} key={item.id}>
              <span className={`learn-number${complete ? ' is-done' : ''}`} aria-label={complete ? `Lesson ${index + 1}, complete` : `Lesson ${index + 1}`}>{complete ? '✓' : String(index + 1).padStart(2, '0')}</span>
              <span className="learn-row-title">{item.title}<small>{complete ? `Drill ${result.drill} · Quiz ${result.quiz}` : 'Read · practice · check'}</small></span>
              <span className="learn-arrow" aria-hidden="true">↗</span>
            </a>;
          })}
        </div>
      </section>
    );
  }

  if (!canStudy(lesson.level)) {
    return <section id="learn" className="learn-view">
      <a href="#learn">← All available lessons</a>
      <h1>Expert lessons</h1>
      <button type="button" className="btn" onClick={requestUpgrade}>View upgrade options</button>
    </section>;
  }

  const listHref = `#learn/${lesson.level.toLowerCase()}`;
  const result = progress.results[lesson.id];
  return (
    <section id="learn" className="learn-view">
      <header className="lesson-head">
        <a href={listHref} className="lesson-back">← All {lesson.level} lessons</a>
        <p className="kicker">{lesson.level.toUpperCase()} / {String(lessons.filter((item) => item.level === lesson.level).findIndex((item) => item.id === lesson.id) + 1).padStart(2, '0')}</p>
        <h1>{lesson.title}</h1>
        <p className="lesson-body">{lesson.body}</p>
      </header>

      <div className="lesson-work">
        <div className="lesson-progressline"><span className={stage === 'drill' ? 'active' : ''}>01 / Drill</span><i /><span className={stage !== 'drill' ? 'active' : ''}>02 / Quiz</span><i /><span className={stage === 'complete' ? 'active' : ''}>03 / Filed</span></div>

        {stage === 'drill' && <article className="lesson-card" aria-labelledby="drill-title">
          <p className="kicker">INTERACTIVE DRILL</p><h2 id="drill-title">{lesson.drill.prompt}</h2>
          <div className="drill-options" data-lesson={lesson.id} role="radiogroup" aria-label="Choose a specimen">
            {lesson.drill.variants.map((variant, index) => <button type="button" role="radio" aria-checked={selected === index} className={`drill-option${selected === index ? ' selected' : ''}`} key={`${lesson.id}-variant-${index}`} onClick={() => { setSelected(index); setFeedback(''); }}>
              <Specimen variant={variant} /><span className="drill-label"><span>{variant.label}</span><span className="radio-mark" aria-hidden="true" /></span>
            </button>)}
          </div>
          {feedback && <p className="lesson-feedback" role="status">{feedback}</p>}
          <button type="button" className="btn" disabled={selected === null} onClick={checkDrill}>Check drill</button>
        </article>}

        {stage === 'quiz' && <article className="lesson-card" aria-labelledby="quiz-title">
          <p className="kicker">QUICK CHECK / {drillScore} POINTS</p><h2 id="quiz-title">{lesson.quiz.prompt}</h2>
          <div className="quiz-options" role="radiogroup" aria-label="Choose an answer">
            {lesson.quiz.options.map((option, index) => <button type="button" role="radio" aria-checked={selected === index} className={`quiz-option${selected === index ? ' selected' : ''}`} key={`${lesson.id}-answer-${index}`} onClick={() => { setSelected(index); setFeedback(''); }}><span className="quiz-index">{String.fromCharCode(65 + index)}</span><span>{option}</span><span className="radio-mark" aria-hidden="true" /></button>)}
          </div>
          {feedback && <p className="lesson-feedback" role="status">{feedback}</p>}
          <button type="button" className="btn" disabled={selected === null} onClick={submitQuiz}>Submit answer</button>
        </article>}

        {stage === 'complete' && <article className="lesson-card lesson-result" aria-live="polite">
          <p className="kicker">LESSON COMPLETE</p><h2>Good eye. Keep going.</h2>
          <p className="lesson-feedback">{lesson.drill.why}</p>
          <p className="lesson-feedback">{feedback}</p>
          <div className="score-pair"><div><span>DRILL</span><strong>{drillScore}<small> / 100</small></strong></div><div><span>QUIZ</span><strong>{quizScore}<small> / 100</small></strong></div></div>
          {persistenceError ? <p className="learn-error" role="alert">{persistenceError} <button type="button" className="text-button" onClick={retrySave}>Retry saving</button></p> : <p className="save-note">{saved ? 'Progress saved on this device.' : 'Saving progress…'}</p>}
          {result && <p className="save-note">Best saved scores · Drill {result.drill} / Quiz {result.quiz}</p>}
          <a className="btn" href={listHref}>Back to lessons</a>
        </article>}
      </div>
    </section>
  );
}
