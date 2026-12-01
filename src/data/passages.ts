import {
  GradeNumber,
  LevelId,
  ReadingPassage,
  SemanticRole,
} from '../types/literacy';
import { PASSAGES_5_6 } from './passages_5_6';
import { PASSAGES_7_8 } from './passages_7_8';
import { PASSAGES_9 } from './passages_9';

export const GRADES: GradeNumber[] = [5, 6, 7, 8, 9];

export const LEVEL_ORDER: LevelId[] = ['basic', 'advanced', 'expert'];

export const LEVEL_META: Record<
  LevelId,
  {
    id: LevelId;
    title: string;
    shortTitle: string;
    subtitle: string;
    cardBg: string;
    cardBorder: string;
    activeRing: string;
    badgeClass: string;
    accentText: string;
  }
> = {
  basic: {
    id: 'basic',
    title: 'Уровень 1 · Базовый',
    shortTitle: 'Базовый',
    subtitle: 'Поиск точных фактов, структура абзаца и главная мысль',
    cardBg: 'bg-emerald-50/70',
    cardBorder: 'border-emerald-200',
    activeRing: 'border-emerald-600 ring-2 ring-emerald-200 bg-emerald-50',
    badgeClass: 'bg-emerald-600 text-white',
    accentText: 'text-emerald-800',
  },
  advanced: {
    id: 'advanced',
    title: 'Уровень 2 · Продвинутый',
    shortTitle: 'Продвинутый',
    subtitle: 'Причинные связи, факт vs мнение и работа с таблицами',
    cardBg: 'bg-sky-50/70',
    cardBorder: 'border-sky-200',
    activeRing: 'border-sky-600 ring-2 ring-sky-200 bg-sky-50',
    badgeClass: 'bg-sky-600 text-white',
    accentText: 'text-sky-800',
  },
  expert: {
    id: 'expert',
    title: 'Уровень 3 · Экспертный',
    shortTitle: 'Экспертный',
    subtitle: 'Скрытые смыслы, критическая оценка и проверка аргументов',
    cardBg: 'bg-violet-50/70',
    cardBorder: 'border-violet-200',
    activeRing: 'border-violet-600 ring-2 ring-violet-200 bg-violet-50',
    badgeClass: 'bg-violet-600 text-white',
    accentText: 'text-violet-800',
  },
};

export const SEMANTIC_ROLE_META: Record<
  SemanticRole,
  {
    label: string;
    shortTag: string;
    description: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    badgeBgClass: string;
  }
> = {
  thesis: {
    label: 'Главная мысль (Тезис)',
    shortTag: 'Тезис',
    description: 'Ключевое утверждение автора, которое объясняет суть текста или абзаца.',
    bgClass: 'bg-indigo-50/90',
    textClass: 'text-indigo-950',
    borderClass: 'border-indigo-300',
    badgeBgClass: 'bg-indigo-600 text-white',
  },
  fact: {
    label: 'Подтверждённый факт',
    shortTag: 'Факт',
    description: 'Проверяемые данные, результаты наблюдений, цифры или точные события.',
    bgClass: 'bg-emerald-50/90',
    textClass: 'text-emerald-950',
    borderClass: 'border-emerald-300',
    badgeBgClass: 'bg-emerald-600 text-white',
  },
  cause: {
    label: 'Причина и следствие',
    shortTag: 'Причина → Следствие',
    description: 'Фрагмент, объясняющий, почему произошло явление и к чему оно привело.',
    bgClass: 'bg-amber-50/90',
    textClass: 'text-amber-950',
    borderClass: 'border-amber-300',
    badgeBgClass: 'bg-amber-600 text-white',
  },
  opinion: {
    label: 'Мнение или оценка',
    shortTag: 'Мнение',
    description: 'Личное суждение, предположение, образное сравнение или рекомендация.',
    bgClass: 'bg-rose-50/90',
    textClass: 'text-rose-950',
    borderClass: 'border-rose-300',
    badgeBgClass: 'bg-rose-600 text-white',
  },
};

export const READING_PASSAGES: ReadingPassage[] = [
  ...PASSAGES_5_6,
  ...PASSAGES_7_8,
  ...PASSAGES_9,
];
