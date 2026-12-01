import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Eraser,
  Eye,
  HelpCircle,
  Layers,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  GRADES,
  LEVEL_META,
  LEVEL_ORDER,
  READING_PASSAGES,
  SEMANTIC_ROLE_META,
} from '../data/passages';
import {
  AppSection,
  CompetencyKey,
  GradeNumber,
  LevelId,
  ReadingPassage,
  SemanticRole,
  UserRole,
} from '../types/literacy';

interface TextTrainerProps {
  initialPassageId?: string;
  initialGrade?: GradeNumber;
  initialLevel?: LevelId;
  onOpenAuth?: (mode: 'login' | 'register', role?: UserRole) => void;
  onNavigate?: (section: AppSection) => void;
}

const ROLE_ORDER: SemanticRole[] = ['thesis', 'fact', 'cause', 'opinion'];
const STORAGE_KEY = 'smysloteka_trainer_completed_v2';

const LEVEL_ICONS: Record<LevelId, React.ReactNode> = {
  basic: <Compass className="w-4 h-4 text-emerald-700" />,
  advanced: <Layers className="w-4 h-4 text-sky-700" />,
  expert: <Award className="w-4 h-4 text-violet-700" />,
};

export const TextTrainer: React.FC<TextTrainerProps> = ({
  initialPassageId,
  initialGrade,
  initialLevel,
  onOpenAuth,
  onNavigate,
}) => {
  const { user, recordAttempt } = useAuth();
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [savedPisaPassages, setSavedPisaPassages] = useState<Record<string, boolean>>({});

  const defaultGrade: GradeNumber = useMemo(() => {
    if (initialGrade) return initialGrade;
    if (user?.grade) {
      const n = parseInt(user.grade, 10);
      if (n >= 5 && n <= 9) return n as GradeNumber;
    }
    return 5;
  }, [initialGrade, user]);

  const [selectedGrade, setSelectedGrade] = useState<GradeNumber>(defaultGrade);
  const [selectedLevel, setSelectedLevel] = useState<LevelId>(initialLevel || 'basic');

  useEffect(() => {
    if (initialPassageId) {
      const target = READING_PASSAGES.find((p) => p.id === initialPassageId);
      if (target) {
        setSelectedGrade(target.grade);
        setSelectedLevel(target.level);
        return;
      }
    }
    if (initialGrade) setSelectedGrade(initialGrade);
    if (initialLevel) setSelectedLevel(initialLevel);
  }, [initialPassageId, initialGrade, initialLevel]);

  const gradePassages = useMemo(
    () => READING_PASSAGES.filter((p) => p.grade === selectedGrade),
    [selectedGrade]
  );

  const passage: ReadingPassage = useMemo(() => {
    return (
      gradePassages.find((p) => p.level === selectedLevel) ||
      gradePassages[0] ||
      READING_PASSAGES[0]
    );
  }, [gradePassages, selectedLevel]);

  const [stage, setStage] = useState<'markup' | 'questions'>('markup');
  const [activeBrush, setActiveBrush] = useState<SemanticRole | 'erase'>('thesis');
  const [userMarks, setUserMarks] = useState<Record<string, SemanticRole>>({});
  const [markupChecked, setMarkupChecked] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [highlightedEvidenceId, setHighlightedEvidenceId] = useState<string | null>(null);

  const [questionAnswers, setQuestionAnswers] = useState<Record<string, number>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});

  const [completedPassages, setCompletedPassages] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setUserMarks({});
    setMarkupChecked(false);
    setShowHints(false);
    setHighlightedEvidenceId(null);
    setStage('markup');
    setSaveNotice(null);
  }, [passage.id]);

  const markPassageCompleted = (id: string) => {
    setCompletedPassages((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleSentenceClick = (sentenceId: string) => {
    if (stage !== 'markup') return;
    setHighlightedEvidenceId(null);
    setUserMarks((prev) => {
      const next = { ...prev };
      if (activeBrush === 'erase' || next[sentenceId] === activeBrush) {
        delete next[sentenceId];
      } else {
        next[sentenceId] = activeBrush;
      }
      return next;
    });
    if (markupChecked) {
      setMarkupChecked(false);
    }
  };

  const handleCheckMarkup = async () => {
    setMarkupChecked(true);
    const correctCount = passage.sentences.filter(
      (s) => userMarks[s.id] === s.correctRole
    ).length;
    if (correctCount === passage.sentences.length) {
      markPassageCompleted(passage.id);
    }
    if (user) {
      const saved = await recordAttempt({
        kind: 'markup',
        passageId: passage.id,
        title: `${passage.gradeLabel} (${passage.levelLabel}): ${passage.title}`,
        gradeLabel: passage.gradeLabel,
        correct: correctCount,
        total: passage.sentences.length,
      });
      if (saved) {
        setSaveNotice('Результат разметки сохранён в динамику достижений.');
      }
    }
  };

  const handleApplySolution = () => {
    const solved: Record<string, SemanticRole> = {};
    passage.sentences.forEach((s) => {
      solved[s.id] = s.correctRole;
    });
    setUserMarks(solved);
    setMarkupChecked(true);
  };

  const handleResetMarkup = () => {
    setUserMarks({});
    setMarkupChecked(false);
    setHighlightedEvidenceId(null);
    setSaveNotice(null);
  };

  const handleSelectOption = async (questionId: string, optionIdx: number) => {
    setQuestionAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
    setCheckedQuestions((prev) => ({ ...prev, [questionId]: true }));

    const updatedAnswers = { ...questionAnswers, [questionId]: optionIdx };
    const allAnswered = passage.questions.every(
      (q) => updatedAnswers[q.id] !== undefined
    );
    const correctCount = passage.questions.filter(
      (q) => updatedAnswers[q.id] === q.correctIndex
    ).length;

    if (correctCount === passage.questions.length) {
      markPassageCompleted(passage.id);
    }

    if (user && allAnswered && !savedPisaPassages[passage.id]) {
      const competencies: Partial<
        Record<CompetencyKey, { correct: number; total: number }>
      > = {};
      passage.questions.forEach((q) => {
        if (!competencies[q.competency]) {
          competencies[q.competency] = { correct: 0, total: 0 };
        }
        competencies[q.competency]!.total += 1;
        if (updatedAnswers[q.id] === q.correctIndex) {
          competencies[q.competency]!.correct += 1;
        }
      });

      const saved = await recordAttempt({
        kind: 'pisa',
        passageId: passage.id,
        title: `${passage.gradeLabel} (${passage.levelLabel}): ${passage.title}`,
        gradeLabel: passage.gradeLabel,
        correct: correctCount,
        total: passage.questions.length,
        competencies,
      });
      if (saved) {
        setSavedPisaPassages((prev) => ({ ...prev, [passage.id]: true }));
        setSaveNotice('Результат по заданиям PISA сохранён в динамику достижений.');
      }
    }
  };

  const handleLocateEvidence = (sentenceId: string) => {
    setStage('markup');
    setHighlightedEvidenceId(sentenceId);
    window.setTimeout(() => {
      const el = document.getElementById(`sentence-${sentenceId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const paragraphs = useMemo(() => {
    const grouped: Record<number, typeof passage.sentences> = {};
    passage.sentences.forEach((s) => {
      if (!grouped[s.paragraphIndex]) grouped[s.paragraphIndex] = [];
      grouped[s.paragraphIndex].push(s);
    });
    return Object.entries(grouped)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([idx, items]) => ({ index: Number(idx), items }));
  }, [passage]);

  const markedCount = Object.keys(userMarks).length;
  const totalSentences = passage.sentences.length;
  const correctMarkupCount = passage.sentences.filter(
    (s) => userMarks[s.id] === s.correctRole
  ).length;
  const answeredQuestionsCount = passage.questions.filter(
    (q) => questionAnswers[q.id] !== undefined
  ).length;
  const correctQuestionsCount = passage.questions.filter(
    (q) => questionAnswers[q.id] === q.correctIndex
  ).length;

  const totalCompletedCount = completedPassages.length;
  const studentTitle =
    totalCompletedCount >= 10
      ? 'Мастер смыслового чтения'
      : totalCompletedCount >= 5
      ? 'Аналитик текстов'
      : totalCompletedCount >= 2
      ? 'Исследователь смыслов'
      : 'Начинающий читатель';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-6">
      {/* Vibrant Header & Overall Mastery Banner */}
      <div className="bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50 border border-indigo-200/80 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-semibold text-indigo-700 mb-1">
            Банк заданий для 5–9 классов · 3 уровня в каждом классе
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
            Выбери свой класс и уровень сложности
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            В каждом классе есть 3 ступени: Базовый, Продвинутый и Экспертный — проходи их шаг за шагом!
          </p>
        </div>

        <div className="bg-white/95 border border-indigo-200 rounded-xl p-4 min-w-[240px] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-bold text-indigo-900">{studentTitle}</span>
            <span className="font-mono font-semibold text-slate-700 tabular-nums">
              {totalCompletedCount} / {READING_PASSAGES.length}
            </span>
          </div>
          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-sky-500 to-violet-600 transition-all duration-300"
              style={{
                width: `${Math.max(
                  Math.round((totalCompletedCount / READING_PASSAGES.length) * 100),
                  5
                )}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Step 1: Vibrant Grade Selector (5, 6, 7, 8, 9) */}
      <div className="flex flex-wrap items-center gap-2.5">
        {GRADES.map((g) => {
          const isSelected = selectedGrade === g;
          const passagesInGrade = READING_PASSAGES.filter((p) => p.grade === g);
          const doneInGrade = passagesInGrade.filter((p) =>
            completedPassages.includes(p.id)
          ).length;

          return (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGrade(g)}
              className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all inline-flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                isSelected
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
              }`}
            >
              <span>{g} класс</span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isSelected ? 'text-indigo-100' : 'text-slate-400'
                }`}
              >
                {doneInGrade}/3
              </span>
            </button>
          );
        })}
      </div>

      {/* Step 2: 3 Level Cards FOR THE SELECTED GRADE (Базовый, Продвинутый, Экспертный) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {LEVEL_ORDER.map((lvl) => {
          const meta = LEVEL_META[lvl];
          const item = gradePassages.find((p) => p.level === lvl);
          if (!item) return null;
          const isSelected = passage.id === item.id;
          const isCompleted = completedPassages.includes(item.id);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedLevel(lvl)}
              className={`text-left p-5 rounded-2xl border transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                isSelected
                  ? meta.activeRing
                  : `${meta.cardBg} ${meta.cardBorder} hover:shadow-sm`
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  {LEVEL_ICONS[lvl]}
                  <span className={meta.accentText}>{meta.title}</span>
                </span>

                {isCompleted ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Пройдено</span>
                  </span>
                ) : (
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {item.readingMinutes} мин
                  </span>
                )}
              </div>

              <h2 className="mt-2.5 text-base font-bold text-slate-900 leading-snug">
                {item.title}
              </h2>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                {item.skillFocus}
              </p>
            </button>
          );
        })}
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-xs">
          <div className="pb-5 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className={`font-semibold ${LEVEL_META[passage.level].accentText}`}>
                {passage.gradeLabel} · {passage.levelLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{passage.genre}</span>
              <span aria-hidden="true">·</span>
              <span>{passage.readingMinutes} мин</span>
            </div>
            <h2 className="mt-2 font-editorial text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
              {passage.title}
            </h2>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="Этап работы с текстом"
                className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={stage === 'markup'}
                  onClick={() => setStage('markup')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                    stage === 'markup'
                      ? 'bg-white text-indigo-900 font-semibold shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  1. Смысловая разметка ({markedCount}/{totalSentences})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={stage === 'questions'}
                  onClick={() => setStage('questions')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                    stage === 'questions'
                      ? 'bg-white text-indigo-900 font-semibold shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2. Задания PISA ({correctQuestionsCount}/{passage.questions.length})
                </button>
              </div>
            </div>
          </div>

          {stage === 'markup' ? (
            <div className="mt-6 space-y-6">
              <div className="bg-gradient-to-r from-sky-50 to-indigo-50/70 border border-sky-200 rounded-xl p-4">
                <p className="text-xs font-bold text-sky-900">Ориентир до чтения</p>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed">
                  {passage.preReadingPrompt}
                </p>
              </div>

              <div className="space-y-6 max-w-[70ch]">
                {paragraphs.map((para) => (
                  <div key={para.index} className="space-y-2.5">
                    {showHints && passage.paragraphHints[para.index] && (
                      <p className="text-xs font-medium text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-1.5">
                        Подсказка: {passage.paragraphHints[para.index]}
                      </p>
                    )}
                    <div className="space-y-3">
                      {para.items.map((sentence) => {
                        const assigned = userMarks[sentence.id];
                        const roleMeta = assigned ? SEMANTIC_ROLE_META[assigned] : null;
                        const isEvidenceHighlight = highlightedEvidenceId === sentence.id;
                        const isCorrect =
                          markupChecked && assigned === sentence.correctRole;
                        const isIncorrect =
                          markupChecked && assigned !== sentence.correctRole;

                        return (
                          <div key={sentence.id} id={`sentence-${sentence.id}`}>
                            <button
                              type="button"
                              onClick={() => handleSentenceClick(sentence.id)}
                              className={`w-full text-left p-4 rounded-xl border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                                isEvidenceHighlight
                                  ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-300'
                                  : roleMeta
                                  ? `${roleMeta.bgClass} ${roleMeta.borderClass}`
                                  : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/80'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                <div className="flex items-center gap-2">
                                  {roleMeta ? (
                                    <span
                                      className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded ${roleMeta.badgeBgClass}`}
                                    >
                                      {roleMeta.shortTag}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] font-medium text-slate-400">
                                      Нажмите, чтобы присвоить роль
                                    </span>
                                  )}

                                  {isEvidenceHighlight && (
                                    <span className="text-[11px] font-semibold text-indigo-800">
                                      Опора для ответа
                                    </span>
                                  )}
                                </div>

                                {markupChecked && (
                                  <span
                                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                      isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    {isCorrect ? (
                                      <>
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Верно</span>
                                      </>
                                    ) : (
                                      <>
                                        <AlertCircle className="w-3.5 h-3.5" />
                                        <span>
                                          Ожидается:{' '}
                                          {SEMANTIC_ROLE_META[sentence.correctRole].shortTag}
                                        </span>
                                      </>
                                    )}
                                  </span>
                                )}
                              </div>

                              <p className="text-[15.5px] leading-[1.68] text-slate-900">
                                {sentence.text}
                              </p>
                            </button>

                            {(markupChecked || isEvidenceHighlight) && (
                              <p
                                className={`mt-1.5 px-3 text-xs leading-relaxed ${
                                  isIncorrect ? 'text-rose-800' : 'text-slate-600'
                                }`}
                              >
                                {sentence.explanation}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {passage.dataTable && (
                <div className="pt-4 border-t border-slate-200">
                  <p className="text-sm font-semibold text-slate-900 mb-3">
                    {passage.dataTable.caption}
                  </p>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-indigo-50/60 border-b border-slate-200">
                          {passage.dataTable.headers.map((header) => (
                            <th
                              key={header}
                              className="py-2.5 px-3.5 font-semibold text-slate-800 whitespace-nowrap"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {passage.dataTable.rows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`py-2.5 px-3.5 text-slate-800 ${
                                  cIdx > 0 ? 'font-mono tabular-nums' : 'font-medium'
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {passage.dataTable && (
                <details className="bg-sky-50/60 border border-sky-200 rounded-xl p-4">
                  <summary className="text-sm font-semibold text-slate-900 cursor-pointer select-none">
                    Открыть таблицу к тексту: {passage.dataTable.caption}
                  </summary>
                  <div className="mt-3 overflow-x-auto border border-slate-200 rounded-lg bg-white">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                          {passage.dataTable.headers.map((header) => (
                            <th
                              key={header}
                              className="py-2 px-3 font-semibold text-slate-700 whitespace-nowrap"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {passage.dataTable.rows.map((row, idx) => (
                          <tr key={idx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`py-2 px-3 text-slate-800 ${
                                  cIdx > 0 ? 'font-mono tabular-nums' : 'font-medium'
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}

              {passage.questions.map((question, qIndex) => {
                const selectedIdx = questionAnswers[question.id];
                const isChecked = checkedQuestions[question.id];
                const isRight = isChecked && selectedIdx === question.correctIndex;

                return (
                  <article
                    key={question.id}
                    className="border border-slate-200 rounded-xl p-5 bg-white space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-indigo-700">
                        Задание {qIndex + 1} из {passage.questions.length} ·{' '}
                        {question.competencyLabel}
                      </span>
                      {isChecked && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isRight ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isRight ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Ответ верный</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-4 h-4" />
                              <span>Требует уточнения</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {question.prompt}
                    </h3>

                    <div className="space-y-2">
                      {question.options.map((opt, optIdx) => {
                        const isChosen = selectedIdx === optIdx;
                        const isOptionCorrect = optIdx === question.correctIndex;

                        let optionClasses =
                          'bg-white border-slate-200 text-slate-800 hover:bg-slate-50';
                        if (isChecked) {
                          if (isOptionCorrect) {
                            optionClasses =
                              'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium';
                          } else if (isChosen && !isOptionCorrect) {
                            optionClasses =
                              'bg-rose-50 border-rose-300 text-rose-950';
                          }
                        } else if (isChosen) {
                          optionClasses =
                            'bg-indigo-50 border-indigo-600 text-indigo-950 font-medium';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleSelectOption(question.id, optIdx)}
                            className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${optionClasses}`}
                          >
                            <span className="font-mono text-xs text-slate-500 mt-0.5 shrink-0">
                              {optIdx + 1}.
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {isChecked && (
                      <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {question.explanation}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleLocateEvidence(question.evidenceSentenceId)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Показать опору в тексте</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          {stage === 'markup' ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5 shadow-xs">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Цветные маркеры смыслов
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Выбери кисть и нажимай на предложения слева, чтобы распределить их роли.
                </p>
              </div>

              <div className="space-y-2">
                {ROLE_ORDER.map((role) => {
                  const meta = SEMANTIC_ROLE_META[role];
                  const isActive = activeBrush === role;
                  const count = Object.values(userMarks).filter((r) => r === role).length;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setActiveBrush(role)}
                      className={`w-full text-left p-3 rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                        isActive
                          ? `${meta.bgClass} ${meta.borderClass} ring-2 ring-indigo-300`
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-block px-2 py-0.5 text-xs font-semibold rounded ${meta.badgeBgClass}`}
                        >
                          {meta.shortTag}
                        </span>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          Отмечено: {count}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600 leading-snug">
                        {meta.description}
                      </p>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setActiveBrush('erase')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                    activeBrush === 'erase'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Снять метку с предложения</span>
                  </span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-700 inline-flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                  <span>Подсказки по абзацам</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showHints}
                  onClick={() => setShowHints((prev) => !prev)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    showHints
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {showHints ? 'Включены' : 'Показать'}
                </button>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-2.5">
                <button
                  type="button"
                  onClick={handleCheckMarkup}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-xl transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  Проверить разметку ({markedCount}/{totalSentences})
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleApplySolution}
                    className="py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Показать эталон</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetMarkup}
                    className="py-2 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Сбросить</span>
                  </button>
                </div>
              </div>

              {markupChecked && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">
                      Точность разметки
                    </span>
                    <span className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                      {correctMarkupCount} / {totalSentences}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {correctMarkupCount === totalSentences
                      ? 'Отлично! Все смысловые роли определены точно. Переходи ко второму этапу — заданиям PISA.'
                      : 'Посмотри подсказки под предложениями с пометкой «Уточнить», а затем переходи к вопросам.'}
                  </p>
                  {saveNotice && (
                    <p className="text-xs font-semibold text-emerald-800">{saveNotice}</p>
                  )}
                  {!user && onOpenAuth && (
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register', 'student')}
                      className="w-full py-1.5 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      Войти, чтобы сохранить динамику →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setStage('questions')}
                    className="w-full mt-1 py-2 px-3 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
                  >
                    Перейти к заданиям PISA →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-slate-900">
                <BookOpenCheck className="w-5 h-5 text-indigo-700" />
                <h3 className="text-base font-bold">Прогресс по тексту</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-xs text-slate-500">Выполнено заданий</p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {answeredQuestionsCount} / {passage.questions.length}
                  </p>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  <p className="text-xs text-emerald-800">Верных ответов</p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    {correctQuestionsCount} / {passage.questions.length}
                  </p>
                </div>
              </div>
              {saveNotice && (
                <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                  {saveNotice}
                </p>
              )}
              {!user && onOpenAuth && answeredQuestionsCount === passage.questions.length && (
                <button
                  type="button"
                  onClick={() => onOpenAuth('register', 'student')}
                  className="w-full py-2 px-3 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                >
                  Войти и сохранить результат в динамику
                </button>
              )}
              {user && onNavigate && savedPisaPassages[passage.id] && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(user.role === 'teacher' ? 'teacher-analytics' : 'profile')
                  }
                  className="w-full py-2 px-3 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                >
                  Открыть динамику достижений →
                </button>
              )}
              <button
                type="button"
                onClick={() => setStage('markup')}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Вернуться к тексту и разметке
              </button>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};
