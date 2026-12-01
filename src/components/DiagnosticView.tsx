import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Compass,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COMPETENCY_META, DIAGNOSTIC_QUESTIONS } from '../data/diagnostic';
import { LEVEL_META, READING_PASSAGES } from '../data/passages';
import {
  AppSection,
  CompetencyKey,
  DiagnosticResult,
  GradeNumber,
  LevelId,
  UserRole,
} from '../types/literacy';
import { ResilientImage } from './ResilientImage';

interface DiagnosticViewProps {
  onOpenRecommendedPassage: (
    passageId: string,
    grade?: GradeNumber,
    level?: LevelId
  ) => void;
  onOpenAuth?: (mode: 'login' | 'register', role?: UserRole) => void;
  onNavigate?: (section: AppSection) => void;
}

const DIAG_STORAGE_KEY = 'smysloteka_diagnostic_result_v1';

const COMPETENCY_KEYS: CompetencyKey[] = [
  'retrieval',
  'interpretation',
  'evaluation',
  'noncontinuous',
];

const COMPETENCY_COLOR_STYLES: Record<
  CompetencyKey,
  { bg: string; border: string; bar: string; activeText: string }
> = {
  retrieval: {
    bg: 'bg-emerald-50/80',
    border: 'border-emerald-300',
    bar: 'bg-emerald-600',
    activeText: 'text-emerald-900',
  },
  interpretation: {
    bg: 'bg-sky-50/80',
    border: 'border-sky-300',
    bar: 'bg-sky-600',
    activeText: 'text-sky-900',
  },
  evaluation: {
    bg: 'bg-amber-50/80',
    border: 'border-amber-300',
    bar: 'bg-amber-600',
    activeText: 'text-amber-900',
  },
  noncontinuous: {
    bg: 'bg-violet-50/80',
    border: 'border-violet-300',
    bar: 'bg-violet-600',
    activeText: 'text-violet-900',
  },
};

export const DiagnosticView: React.FC<DiagnosticViewProps> = ({
  onOpenRecommendedPassage,
  onOpenAuth,
  onNavigate,
}) => {
  const { user, recordAttempt } = useAuth();
  const [savedToProfile, setSavedToProfile] = useState(false);
  const [savedResult, setSavedResult] = useState<DiagnosticResult | null>(() => {
    try {
      const raw = localStorage.getItem(DIAG_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as DiagnosticResult) : null;
    } catch {
      return null;
    }
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showReview, setShowReview] = useState(false);

  const currentQuestion = DIAGNOSTIC_QUESTIONS[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const isFinished = savedResult !== null && !showReview;

  const handleChooseOption = (optIndex: number) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIndex }));
  };

  const handleFinish = async () => {
    const scores: Record<CompetencyKey, { correct: number; total: number }> = {
      retrieval: { correct: 0, total: 0 },
      interpretation: { correct: 0, total: 0 },
      evaluation: { correct: 0, total: 0 },
      noncontinuous: { correct: 0, total: 0 },
    };

    let totalCorrect = 0;
    DIAGNOSTIC_QUESTIONS.forEach((q) => {
      scores[q.competency].total += 1;
      if (answers[q.id] === q.correctIndex) {
        scores[q.competency].correct += 1;
        totalCorrect += 1;
      }
    });

    const result: DiagnosticResult = {
      completedAt: new Date().toLocaleDateString('ru-RU'),
      scores,
      totalCorrect,
      totalQuestions: DIAGNOSTIC_QUESTIONS.length,
    };

    setSavedResult(result);
    setShowReview(false);
    try {
      localStorage.setItem(DIAG_STORAGE_KEY, JSON.stringify(result));
    } catch {
      // Ignore storage error
    }

    if (user) {
      const ok = await recordAttempt({
        kind: 'diagnostic',
        passageId: 'pisa-diagnostic-v1',
        title: 'Экспресс-диагностика читательской грамотности',
        gradeLabel: user.grade,
        correct: totalCorrect,
        total: DIAGNOSTIC_QUESTIONS.length,
        competencies: scores,
      });
      setSavedToProfile(ok);
    }
  };

  const handleRetake = () => {
    setSavedResult(null);
    setAnswers({});
    setCurrentIndex(0);
    setShowReview(false);
    setSavedToProfile(false);
    try {
      localStorage.removeItem(DIAG_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  };

  const weakestCompetency = useMemo<CompetencyKey | null>(() => {
    if (!savedResult) return null;
    let lowestRatio = 2;
    let lowestKey: CompetencyKey = 'interpretation';
    COMPETENCY_KEYS.forEach((key) => {
      const { correct, total } = savedResult.scores[key];
      const ratio = total > 0 ? correct / total : 1;
      if (ratio < lowestRatio) {
        lowestRatio = ratio;
        lowestKey = key;
      }
    });
    return lowestKey;
  }, [savedResult]);

  const recommendedLevel: LevelId = useMemo(() => {
    if (!savedResult) return 'basic';
    if (savedResult.totalCorrect >= 5) return 'expert';
    if (savedResult.totalCorrect >= 3) return 'advanced';
    return 'basic';
  }, [savedResult]);

  const userGradeNum: GradeNumber = useMemo(() => {
    if (user?.grade) {
      const parsed = parseInt(user.grade, 10);
      if (parsed >= 5 && parsed <= 9) return parsed as GradeNumber;
    }
    return 7;
  }, [user]);

  if (isFinished && savedResult) {
    const levelMeta = LEVEL_META[recommendedLevel];
    const matchingPassage =
      READING_PASSAGES.find(
        (p) => p.grade === userGradeNum && p.level === recommendedLevel
      ) || READING_PASSAGES[0];

    return (
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-indigo-700">
              Итоги входной диагностики · {savedResult.completedAt}
            </p>
            <h1 className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
              Ваш уровень и профиль читательской грамотности
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowReview(true)}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              Разобрать ответы
            </button>
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Пройти заново</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 bg-gradient-to-br from-white via-indigo-50/50 to-sky-50/70 border border-indigo-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Результат диагностики</p>
              <div className="mt-2 font-mono text-4xl font-bold text-slate-900 tabular-nums">
                {savedResult.totalCorrect} из {savedResult.totalQuestions}
              </div>
              <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200">
                <Compass className="w-4 h-4 text-indigo-600" />
                <span>Рекомендуем: {levelMeta.title} ({userGradeNum} класс)</span>
              </div>
              <p className="mt-3 text-sm text-slate-700 leading-relaxed">
                {savedResult.totalCorrect >= 5
                  ? 'Отличное понимание текста, таблиц и подтекста! Начинайте с Экспертного уровня в своём классе.'
                  : savedResult.totalCorrect >= 3
                  ? 'Уверенная база по поиску фактов. Потренируйте Продвинутый уровень в своём классе — разделение фактов и мнений.'
                  : 'Отличный старт! Начните с Базового уровня в своём классе, чтобы уверенно выделять главную мысль и причины.'}
              </p>
            </div>

            {weakestCompetency && (
              <div className="mt-6 pt-5 border-t border-indigo-200/70 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-700">
                    Первое рекомендуемое задание
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    «{matchingPassage.title}»
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {userGradeNum} класс · {levelMeta.shortTitle} · {matchingPassage.skillFocus}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenRecommendedPassage(
                        matchingPassage.id,
                        userGradeNum,
                        recommendedLevel
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-lg transition-all shadow-sm"
                  >
                    <span>Открыть задание</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {user && onNavigate && savedToProfile && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(
                          user.role === 'teacher' ? 'teacher-analytics' : 'profile'
                        )
                      }
                      className="px-3.5 py-2.5 text-xs font-semibold text-indigo-900 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      К динамике достижений
                    </button>
                  )}

                  {!user && onOpenAuth && (
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register', 'student')}
                      className="px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      Войти и сохранить динамику
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900">
              Разбивка по 4 читательским компетенциям (формат PISA)
            </h2>
            <div className="space-y-4">
              {COMPETENCY_KEYS.map((key) => {
                const meta = COMPETENCY_META[key];
                const styles = COMPETENCY_COLOR_STYLES[key];
                const { correct, total } = savedResult.scores[key];
                const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
                const isStrong = pct >= 75;
                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-slate-900">
                        {meta.title}
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                        {correct}/{total} ({pct}%) · {isStrong ? 'Сформировано' : 'Требует практики'}
                      </span>
                    </div>
                    <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                      <div
                        className={`h-full transition-all duration-300 ${styles.bar}`}
                        style={{ width: `${Math.max(pct, 8)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-4 pt-0.5">
                      <p className="text-xs text-slate-500">{meta.description}</p>
                      <button
                        type="button"
                        onClick={() => {
                          const target = READING_PASSAGES.find(
                            (p) => p.id === meta.recommendedPassageId
                          );
                          onOpenRecommendedPassage(
                            meta.recommendedPassageId,
                            target?.grade,
                            target?.level
                          );
                        }}
                        className="text-xs font-semibold text-indigo-700 hover:underline whitespace-nowrap shrink-0"
                      >
                        Тренировать →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (showReview && savedResult) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h1 className="font-editorial text-2xl font-bold text-slate-900">
              Разбор диагностических заданий
            </h1>
            <p className="text-sm text-slate-600">
              Пояснения к каждому вопросу с указанием проверяемой компетенции.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowReview(false)}
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap"
          >
            К результатам
          </button>
        </div>

        <div className="space-y-5">
          {DIAGNOSTIC_QUESTIONS.map((q, idx) => {
            const chosen = answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            return (
              <article
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Вопрос {idx + 1} · {q.competencyLabel} · {q.gradeTag}
                  </span>
                  {chosen !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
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
                          <span>Ошибка</span>
                        </>
                      )}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-900">{q.prompt}</p>
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
                  Верный ответ: {q.options[q.correctIndex]}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{q.explanation}</p>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8">
      {/* Vibrant Gradient Studio Header */}
      <div className="bg-gradient-to-br from-indigo-50 via-sky-50 to-emerald-50/70 border border-indigo-200/80 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs font-semibold text-indigo-700">
            Стартовая диагностика для 5–9 классов
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl lg:text-[2.35rem] font-bold text-slate-900 leading-tight text-balance">
            Проверь свой уровень чтения за 4 минуты
          </h1>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
            Выполни 6 увлекательных мини-заданий — система определит твой стартовый уровень (Базовый, Продвинутый или Экспертный) для твоего класса и подскажет, с каких текстов начать.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shadow-xs"
              >
                Как работает сайт
              </button>
            )}
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('bank')}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 rounded-lg transition-all shadow-sm"
              >
                Сразу в банк заданий →
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-xl overflow-hidden border border-white/80 shadow-sm aspect-[4/3]">
            <ResilientImage
              src="/src/assets/images/hero_reading_atelier_1796065968085.jpg"
              alt="Учебная книга и конспект смыслового анализа текста"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Two-Zone Interactive Diagnostic Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-3 pb-4 border-b border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {DIAGNOSTIC_QUESTIONS.map((q, idx) => {
                  const isActive = idx === currentIndex;
                  const isAnswered = answers[q.id] !== undefined;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Вопрос ${idx + 1}`}
                      className={`w-9 h-9 rounded-lg font-mono text-xs font-bold transition-all tabular-nums ${
                        isActive
                          ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm'
                          : isAnswered
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                Выполнено: {answeredCount} / {DIAGNOSTIC_QUESTIONS.length}
              </span>
            </div>

            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 transition-all duration-300"
                style={{
                  width: `${((currentIndex + 1) / DIAGNOSTIC_QUESTIONS.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="text-xs font-medium text-indigo-700">
            {currentQuestion.competencyLabel} · {currentQuestion.gradeTag}
          </div>

          <div className="bg-gradient-to-br from-slate-50 to-sky-50/40 border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-editorial text-lg font-bold text-slate-900">
              {currentQuestion.excerptTitle}
            </h2>
            <p className="text-[15px] text-slate-800 leading-relaxed max-w-[68ch]">
              {currentQuestion.excerptBody}
            </p>

            {currentQuestion.miniTable && (
              <div className="pt-2 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-indigo-50/70 border-b border-slate-200">
                      {currentQuestion.miniTable.headers.map((h) => (
                        <th key={h} className="py-2 px-3 font-semibold text-slate-800">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {currentQuestion.miniTable.rows.map((row, idx) => (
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
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              {currentQuestion.prompt}
            </h3>
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = answers[currentQuestion.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleChooseOption(idx)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition-all flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                      isSelected
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-950 font-semibold shadow-xs'
                        : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={`font-mono text-xs mt-0.5 shrink-0 w-5 h-5 rounded inline-flex items-center justify-center ${
                        isSelected
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              Назад
            </button>

            {currentIndex < DIAGNOSTIC_QUESTIONS.length - 1 ? (
              <button
                type="button"
                disabled={answers[currentQuestion.id] === undefined}
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(DIAGNOSTIC_QUESTIONS.length - 1, prev + 1)
                  )
                }
                className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-lg disabled:opacity-40 disabled:pointer-events-none transition-all shadow-sm"
              >
                Следующий вопрос
              </button>
            ) : (
              <button
                type="button"
                disabled={answeredCount < DIAGNOSTIC_QUESTIONS.length}
                onClick={handleFinish}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-lg disabled:opacity-40 disabled:pointer-events-none transition-all shadow-sm"
              >
                Узнать мой уровень
              </button>
            )}
          </div>
        </div>

        {/* Right: Color-coded Competency Guide */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              4 навыка сильного читателя
            </h3>
            <div className="space-y-3">
              {COMPETENCY_KEYS.map((key) => {
                const meta = COMPETENCY_META[key];
                const styles = COMPETENCY_COLOR_STYLES[key];
                const isCurrent = currentQuestion.competency === key;
                return (
                  <div
                    key={key}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      isCurrent
                        ? `${styles.bg} ${styles.border}`
                        : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    <p
                      className={`text-xs font-bold ${
                        isCurrent ? styles.activeText : 'text-slate-800'
                      }`}
                    >
                      {meta.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 leading-snug">
                      {meta.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {!user && onOpenAuth && (
            <div className="bg-gradient-to-br from-indigo-600 to-violet-700 text-white rounded-2xl p-5 space-y-3 shadow-sm">
              <h3 className="text-sm font-bold">
                Сохраняй достижения в личном дневнике
              </h3>
              <p className="text-xs text-indigo-100 leading-relaxed">
                Создай профиль за 10 секунд, чтобы видеть график роста своих баллов и открывать все уровни в 5–9 классах.
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth('register', 'student')}
                className="w-full py-2.5 px-3 text-xs font-bold text-indigo-900 bg-white hover:bg-indigo-50 rounded-lg transition-colors"
              >
                Войти или создать профиль
              </button>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};
