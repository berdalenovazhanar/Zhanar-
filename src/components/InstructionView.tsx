import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppSection, SemanticRole, UserRole } from '../types/literacy';
import { SEMANTIC_ROLE_META } from '../data/passages';
import { ResilientImage } from './ResilientImage';

interface InstructionViewProps {
  onNavigate: (section: AppSection) => void;
  onOpenAuth: (mode: 'login' | 'register', role?: UserRole) => void;
}

const DEMO_SENTENCES: {
  id: string;
  text: string;
  expected: 'thesis' | 'fact' | 'opinion';
  hint: string;
}[] = [
  {
    id: 'demo-1',
    text: 'Привычка пересказывать абзац своими словами повышает запоминание материала вдвое.',
    expected: 'thesis',
    hint: 'Верно — это главная мысль отрывка (ключевой тезис).',
  },
  {
    id: 'demo-2',
    text: 'В школьном эксперименте 2025 года группа с активным конспектированием набрала 84 балла из 100.',
    expected: 'fact',
    hint: 'Верно — здесь приведены проверяемые цифры и год эксперимента.',
  },
  {
    id: 'demo-3',
    text: 'Пожалуй, такой способ подготовки кажется самым увлекательным для семиклассников.',
    expected: 'opinion',
    hint: 'Верно — слова «пожалуй» и «кажется» выражают личное мнение автора.',
  },
];

export const InstructionView: React.FC<InstructionViewProps> = ({
  onNavigate,
  onOpenAuth,
}) => {
  const { user } = useAuth();
  const [roleTab, setRoleTab] = useState<'student' | 'teacher'>(
    user?.role === 'teacher' ? 'teacher' : 'student'
  );

  // Interactive 10-second live sandbox state
  const [demoBrush, setDemoBrush] = useState<'thesis' | 'fact' | 'opinion'>('thesis');
  const [demoMarks, setDemoMarks] = useState<Record<string, SemanticRole>>({});

  const handleDemoClick = (id: string) => {
    setDemoMarks((prev) => ({
      ...prev,
      [id]: demoBrush,
    }));
  };

  const demoCorrectCount = DEMO_SENTENCES.filter(
    (s) => demoMarks[s.id] === s.expected
  ).length;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Colorful Gradient Header + Role Toggle */}
      <div className="rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-sky-700 text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-sky-200 mb-1.5">
              Инструкция по работе с платформой
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
              Как пользоваться «Смыслотекой»
            </h1>
            <p className="mt-2 text-sm sm:text-base text-indigo-100 leading-relaxed">
              Выберите вашу роль — ученик или учитель — чтобы увидеть пошаговый план работы и попробовать интерактивную разметку текста прямо здесь.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Выбор инструкции для роли"
            className="inline-flex items-center p-1 bg-white/15 border border-white/20 rounded-xl self-start shrink-0 backdrop-blur-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'student'}
              onClick={() => setRoleTab('student')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                roleTab === 'student'
                  ? 'bg-white text-indigo-900 font-bold shadow-sm'
                  : 'text-white/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Я ученик (5–9 кл.)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'teacher'}
              onClick={() => setRoleTab('teacher')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                roleTab === 'teacher'
                  ? 'bg-white text-indigo-900 font-bold shadow-sm'
                  : 'text-white/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Я учитель</span>
            </button>
          </div>
        </div>
      </div>

      {/* Role-Specific Step-by-Step Workflow */}
      {roleTab === 'student' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <article className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  01
                </span>
                <span className="text-[11px] font-semibold text-emerald-700">Старт</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Пройдите диагностику
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Во вкладке «Диагностика» выполните 6 коротких заданий. Система определит ваш уровень и подскажет, какой навык стоит подтянуть первым.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('diagnostic')}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 self-start"
            >
              <span>Перейти к диагностике</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>

          <article className="bg-white border border-sky-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  02
                </span>
                <span className="text-[11px] font-semibold text-sky-700">Профиль</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Войдите в профиль
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Нажмите «Войти» и создайте профиль ученика. Если учитель выдал код класса, укажите его — ваши успехи сразу появятся у преподавателя.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                user ? onNavigate('profile') : onOpenAuth('register', 'student')
              }
              className="text-xs font-bold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 self-start"
            >
              <span>{user ? 'Открыть мой профиль' : 'Создать профиль'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>

          <article className="bg-white border border-amber-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  03
                </span>
                <span className="text-[11px] font-semibold text-amber-700">Тренировка</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Решайте по уровням
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                В «Банке заданий» выберите свой класс (5–9) и один из 3 уровней — Базовый, Продвинутый или Экспертный — и разметьте смысловые роли текста.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bank')}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 inline-flex items-center gap-1 self-start"
            >
              <span>Открыть банк заданий</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>

          <article className="bg-white border border-violet-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="w-8 h-8 rounded-lg bg-violet-100 text-violet-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  04
                </span>
                <span className="text-[11px] font-semibold text-violet-700">Прогресс</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Смотрите свой рост
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Нажмите на своё имя в правом верхнем углу, чтобы увидеть график динамики точности по занятиям и журнал всех выполненных текстов.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                user ? onNavigate('profile') : onOpenAuth('login', 'student')
              }
              className="text-xs font-bold text-violet-700 hover:text-violet-800 inline-flex items-center gap-1 self-start"
            >
              <span>Мои достижения</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <article className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  01
                </span>
                <span className="text-[11px] font-semibold text-emerald-700">Кабинет</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Создайте кабинет учителя
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Зарегистрируйтесь с ролью «Я учитель». Сайт выдаст уникальный код класса (например, <span className="font-mono">7Б-A4F1</span>), который можно скопировать в 1 клик.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                user?.role === 'teacher'
                  ? onNavigate('teacher-analytics')
                  : onOpenAuth('register', 'teacher')
              }
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 self-start"
            >
              <span>{user?.role === 'teacher' ? 'Открыть кабинет' : 'Создать кабинет'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>

          <article className="bg-white border border-sky-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  02
                </span>
                <span className="text-[11px] font-semibold text-sky-700">Класс</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Подключите учеников
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Во вкладке «Учителям» откройте готовый QR-код на экран или скопируйте ссылку для чата класса. Ученики перейдут по ней, и все их результаты синхронизируются с вами.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('teacher-analytics')}
              className="text-xs font-bold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 self-start"
            >
              <span>Перейти во вкладку «Учителям»</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>

          <article className="bg-white border border-amber-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  03
                </span>
                <span className="text-[11px] font-semibold text-amber-700">Мониторинг</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Анализируйте динамику
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Во вкладке «Учителям» вы видите сводный график класса, западающие компетенции и персональную траекторию каждого ученика от первой попытки к текущей.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('teacher-analytics')}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 inline-flex items-center gap-1 self-start"
            >
              <span>Смотреть аналитику класса</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>

          <article className="bg-white border border-violet-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="w-8 h-8 rounded-lg bg-violet-100 text-violet-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  04
                </span>
                <span className="text-[11px] font-semibold text-violet-700">Методика</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Проводите уроки по шаблонам
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Откройте вкладку «Методы и приёмы», копируйте готовые задания (ИНСЕРТ, Фишбоун, «Тонкие и толстые вопросы») и оценивайте ответы по рубрике.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('methods')}
              className="text-xs font-bold text-violet-700 hover:text-violet-800 inline-flex items-center gap-1 self-start"
            >
              <span>Методы и приёмы</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>
        </div>
      )}

      {/* Interactive 10-Second Try-It Sandbox + Visual Illustration */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-semibold text-indigo-700 mb-1">
              Интерактивная проба за 10 секунд
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900">
              Попробуйте смысловую разметку прямо сейчас
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Выберите маркер и нажмите на подходящее предложение ниже. Точно так же устроены все 15 текстов в «Банке заданий».
            </p>
          </div>

          {/* Mini Brush Picker */}
          <div className="flex flex-wrap items-center gap-2">
            {(['thesis', 'fact', 'opinion'] as const).map((role) => {
              const meta = SEMANTIC_ROLE_META[role];
              const active = demoBrush === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setDemoBrush(role)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    active
                      ? `${meta.badgeBgClass} border-transparent shadow-sm scale-[1.02]`
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Маркер: {meta.shortTag}
                </button>
              );
            })}
            <span className="font-mono text-xs font-semibold text-indigo-800 ml-auto tabular-nums">
              Верно: {demoCorrectCount} / {DEMO_SENTENCES.length}
            </span>
          </div>

          {/* 3 Clickable Sentences */}
          <div className="space-y-2.5">
            {DEMO_SENTENCES.map((item) => {
              const chosen = demoMarks[item.id];
              const meta = chosen ? SEMANTIC_ROLE_META[chosen] : null;
              const isRight = chosen === item.expected;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleDemoClick(item.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                      meta
                        ? `${meta.bgClass} ${meta.borderClass}`
                        : 'bg-slate-50 border-slate-200 hover:bg-white hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      {meta ? (
                        <span
                          className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded ${meta.badgeBgClass}`}
                        >
                          {meta.shortTag}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          Нажмите, чтобы отметить
                        </span>
                      )}
                      {chosen && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isRight ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {isRight ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Точно</span>
                            </>
                          ) : (
                            <>
                              <HelpCircle className="w-3.5 h-3.5" />
                              <span>Попробуйте другой маркер</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-900 leading-relaxed">{item.text}</p>
                  </button>
                  {isRight && (
                    <p className="mt-1 px-2 text-xs font-medium text-emerald-800">{item.hint}</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('bank')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-700 to-sky-600 hover:from-indigo-800 hover:to-sky-700 rounded-xl transition-all shadow-sm"
            >
              <span>Перейти в банк заданий</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('diagnostic')}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Сначала проверить уровень
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3]">
            <ResilientImage
              src="/src/assets/images/method_semantic_layers_1796065968467.jpg"
              alt="Схема смысловых слоёв текста: введение, тезис и аргументы"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="bg-gradient-to-br from-slate-50 to-indigo-50/60 border border-indigo-200 rounded-xl p-4 space-y-2">
            <p className="text-xs font-bold text-slate-900">
              3 уровня в каждом классе (5–9 классы)
            </p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                <span className="font-bold text-emerald-900 block">Базовый</span>
                <span className="text-[11px] text-emerald-700">Старт</span>
              </div>
              <div className="bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1.5">
                <span className="font-bold text-sky-900 block">Продвинутый</span>
                <span className="text-[11px] text-sky-700">Глубже</span>
              </div>
              <div className="bg-violet-50 border border-violet-200 rounded-lg px-2.5 py-1.5">
                <span className="font-bold text-violet-900 block">Экспертный</span>
                <span className="text-[11px] text-violet-700">Мастер</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
