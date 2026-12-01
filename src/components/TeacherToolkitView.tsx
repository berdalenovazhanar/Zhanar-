import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { RUBRIC_CRITERIA, TEACHING_METHODS } from '../data/methodology';
import { MethodStage } from '../types/literacy';
import { ResilientImage } from './ResilientImage';

export const TeacherToolkitView: React.FC = () => {
  const [stageFilter, setStageFilter] = useState<MethodStage | 'all'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  const [rubricScores, setRubricScores] = useState<Record<string, number>>({
    'thesis-identification': 3,
    'evidence-usage': 2,
    'implicit-meaning': 3,
    'coherence-conclusion': 2,
  });

  const filteredMethods = useMemo(() => {
    if (stageFilter === 'all') return TEACHING_METHODS;
    return TEACHING_METHODS.filter((m) => m.stage === stageFilter);
  }, [stageFilter]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const totalScore = Object.values(rubricScores).reduce((sum, v) => sum + v, 0);
  const maxScore = RUBRIC_CRITERIA.length * 4;

  const levelSummary = useMemo(() => {
    if (totalScore >= 14) {
      return {
        title: 'Высокий уровень смыслового анализа',
        advice: 'Ученик уверенно работает с подтекстом, отличает факты от оценок и аргументирует выводы.',
      };
    }
    if (totalScore >= 10) {
      return {
        title: 'Базовый уверенный уровень',
        advice: 'Основное содержание понято верно; для роста стоит усилить работу с таблицами и проверкой аргументов.',
      };
    }
    return {
      title: 'Требуется адресная поддержка',
      advice: 'Рекомендуются пошаговые приёмы: маркировка текста «ИНСЕРТ» и поиск точного предложения-опоры.',
    };
  }, [totalScore]);

  const generatedFeedbackText = useMemo(() => {
    const lines = RUBRIC_CRITERIA.map((criterion) => {
      const score = rubricScores[criterion.id] ?? 2;
      const level = criterion.levels.find((l) => l.score === score);
      return `— ${criterion.title}: ${level?.label} (${score}/4) — ${level?.descriptor}`;
    });
    return `Оценка смыслового анализа текста (${totalScore} из ${maxScore} баллов — ${levelSummary.title}):\n${lines.join('\n')}\nРекомендация: ${levelSummary.advice}`;
  }, [rubricScores, totalScore, maxScore, levelSummary]);

  const handleCopyFeedback = async () => {
    try {
      await navigator.clipboard.writeText(generatedFeedbackText);
      setCopiedFeedback(true);
      window.setTimeout(() => setCopiedFeedback(false), 2000);
    } catch {
      // Ignore
    }
  };

  const STAGE_COLORS: Record<MethodStage, { border: string; headerBg: string; labelText: string }> = {
    pre: {
      border: 'border-emerald-200',
      headerBg: 'bg-emerald-50 border-emerald-200',
      labelText: 'text-emerald-800',
    },
    while: {
      border: 'border-sky-200',
      headerBg: 'bg-sky-50 border-sky-200',
      labelText: 'text-sky-800',
    },
    post: {
      border: 'border-violet-200',
      headerBg: 'bg-violet-50 border-violet-200',
      labelText: 'text-violet-800',
    },
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Header Banner with Visual */}
      <div className="rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-violet-700 text-white p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-sm">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs font-semibold text-sky-200">
            Педагогическая мастерская · 5–9 классы
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
            Методы и приёмы смыслового чтения
          </h1>
          <p className="text-sm sm:text-base text-indigo-100 leading-relaxed max-w-2xl">
            Проверенные техники работы с текстом на этапах до чтения, во время разбора и после прочтения — для уроков русского языка, литературы, истории, биологии и самостоятельной подготовки.
          </p>

          <div
            role="group"
            aria-label="Фильтр по этапу урока"
            className="pt-2 inline-flex flex-wrap items-center p-1 bg-white/15 border border-white/20 backdrop-blur-sm rounded-xl"
          >
            {(
              [
                { id: 'all', label: 'Все этапы (6)' },
                { id: 'pre', label: 'До чтения' },
                { id: 'while', label: 'Во время чтения' },
                { id: 'post', label: 'После чтения' },
              ] as { id: MethodStage | 'all'; label: string }[]
            ).map((tab) => {
              const active = stageFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStageFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    active
                      ? 'bg-white text-indigo-900 font-bold shadow-sm'
                      : 'text-white/90 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-xl overflow-hidden border border-white/25 aspect-[4/3] shadow-md">
            <ResilientImage
              src="/src/assets/images/method_infographic_analysis_1796065968975.jpg"
              alt="Рабочая тетрадь со схемами анализа текста и карточками приёмов"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Methods Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMethods.map((method) => {
          const isCopied = copiedId === method.id;
          const stageStyle = STAGE_COLORS[method.stage];
          return (
            <article
              key={method.id}
              className={`bg-white border ${stageStyle.border} rounded-2xl p-6 flex flex-col justify-between shadow-sm`}
            >
              <div className="space-y-3">
                <div className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${stageStyle.headerBg} ${stageStyle.labelText}`}>
                  {method.stageLabel} · {method.grades}
                </div>
                <h2 className="text-lg font-bold text-slate-900 leading-snug">
                  {method.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {method.summary}
                </p>

                <div className="pt-2">
                  <p className="text-xs font-semibold text-slate-800 mb-2">
                    Порядок применения:
                  </p>
                  <ol className="space-y-1.5 text-xs text-slate-600">
                    {method.steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono text-indigo-700 font-bold tabular-nums">
                          {i + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Пример задания
                  </p>
                  <p className="mt-1 text-xs text-slate-800 leading-relaxed">
                    {method.examplePrompt}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleCopy(method.id, method.copyTemplate)}
                  className="w-full py-2.5 px-3 text-xs font-semibold text-indigo-900 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span className="text-emerald-800">Шаблон скопирован</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Скопировать шаблон для урока</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Interactive Rubric Grading Tool */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-indigo-800 mb-1">
              Критериальная оценка разбора текста
            </p>
            <h2 className="font-editorial text-2xl font-bold text-slate-900">
              Интерактивная матрица проверки смыслового анализа
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Выберите уровень по каждому из 4 критериев, чтобы автоматически рассчитать балл и сформировать отзыв.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 shrink-0">
            <span className="text-xs text-slate-500 block">Итоговый балл</span>
            <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {totalScore} / {maxScore}
            </span>
          </div>
        </div>

        <div className="space-y-5">
          {RUBRIC_CRITERIA.map((criterion) => {
            const activeScore = rubricScores[criterion.id];
            return (
              <div
                key={criterion.id}
                className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
              >
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    {criterion.title}
                  </h3>
                  <p className="text-xs text-slate-600">{criterion.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {criterion.levels.map((lvl) => {
                    const selected = activeScore === lvl.score;
                    return (
                      <button
                        key={lvl.score}
                        type="button"
                        onClick={() =>
                          setRubricScores((prev) => ({
                            ...prev,
                            [criterion.id]: lvl.score,
                          }))
                        }
                        className={`text-left p-3 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 ${
                          selected
                            ? 'bg-indigo-50 border-indigo-700 ring-1 ring-indigo-700'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {lvl.label}
                          </span>
                          <span className="font-mono text-xs font-semibold text-indigo-800 tabular-nums">
                            {lvl.score} б.
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600 leading-snug">
                          {lvl.descriptor}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-sky-50 border border-indigo-200 rounded-2xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-indigo-900">
                {levelSummary.title}
              </span>
              <p className="text-xs text-slate-600 mt-0.5">
                Готовый текст обратной связи для ученика или родителей
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyFeedback}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-700 to-sky-600 hover:from-indigo-800 hover:to-sky-700 rounded-xl transition-all whitespace-nowrap shrink-0 self-start sm:self-center shadow-sm"
            >
              {copiedFeedback ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Отзыв скопирован</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Скопировать отзыв</span>
                </>
              )}
            </button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-white border border-slate-200 rounded-lg p-4 leading-relaxed">
            {generatedFeedbackText}
          </pre>
        </div>
      </div>
    </section>
  );
};
