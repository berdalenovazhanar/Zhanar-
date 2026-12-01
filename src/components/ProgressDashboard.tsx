import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Eye,
  GraduationCap,
  Minus,
  QrCode,
  Search,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COMPETENCY_META } from '../data/diagnostic';
import { READING_PASSAGES } from '../data/passages';
import { ClassInviteModal } from './ClassInviteModal';
import { TeacherQrGenerator } from './TeacherQrGenerator';
import {
  AppSection,
  AttemptKind,
  CompetencyKey,
  ProgressAttempt,
  StudentProgressSummary,
  UserRole,
} from '../types/literacy';

interface ProgressDashboardProps {
  mode: 'teacher-analytics' | 'profile';
  onOpenAuth: (mode: 'login' | 'register', role?: UserRole) => void;
  onNavigate: (section: AppSection) => void;
}

const COMPETENCY_KEYS: CompetencyKey[] = [
  'retrieval',
  'interpretation',
  'evaluation',
  'noncontinuous',
];

const KIND_LABELS: Record<AttemptKind, string> = {
  markup: 'Смысловая разметка',
  pisa: 'Задания PISA',
  diagnostic: 'Диагностика',
};

const DEMO_CLASS_STUDENTS: StudentProgressSummary[] = [
  {
    student: {
      id: 'demo-s1',
      username: 'alina.7b',
      displayName: 'Алина Морозова',
      role: 'student',
      grade: '7 класс',
      classCode: 'DEMO-7B',
      createdAt: '2026-10-05T09:00:00Z',
    },
    attemptCount: 4,
    firstAccuracy: 50,
    latestAccuracy: 88,
    avgAccuracy: 71,
    deltaPct: 38,
    lastActiveAt: '2026-11-28T15:20:00Z',
    attempts: [
      {
        id: 'd-a1',
        userId: 'demo-s1',
        kind: 'diagnostic',
        passageId: 'pisa-diagnostic-v1',
        title: 'Входная диагностика',
        gradeLabel: '7 класс',
        correct: 3,
        total: 6,
        accuracyPct: 50,
        competencies: {
          retrieval: { correct: 1, total: 1 },
          interpretation: { correct: 1, total: 2 },
          evaluation: { correct: 0, total: 2 },
          noncontinuous: { correct: 1, total: 1 },
        },
        createdAt: '2026-10-12T10:00:00Z',
      },
      {
        id: 'd-a2',
        userId: 'demo-s1',
        kind: 'markup',
        passageId: 'g7-advanced-brain-myth',
        title: 'Миф о десяти процентах мозга',
        gradeLabel: '7 класс · Продвинутый',
        correct: 4,
        total: 6,
        accuracyPct: 67,
        createdAt: '2026-10-24T12:30:00Z',
      },
      {
        id: 'd-a3',
        userId: 'demo-s1',
        kind: 'pisa',
        passageId: 'g7-expert-fast-fashion',
        title: 'Водный след гардероба',
        gradeLabel: '7 класс · Экспертный',
        correct: 2,
        total: 2,
        accuracyPct: 100,
        competencies: {
          noncontinuous: { correct: 1, total: 1 },
          evaluation: { correct: 1, total: 1 },
        },
        createdAt: '2026-11-12T14:15:00Z',
      },
      {
        id: 'd-a4',
        userId: 'demo-s1',
        kind: 'markup',
        passageId: 'g7-expert-fast-fashion',
        title: 'Водный след гардероба (повтор)',
        gradeLabel: '7 класс · Экспертный',
        correct: 5,
        total: 6,
        accuracyPct: 83,
        createdAt: '2026-11-28T15:20:00Z',
      },
    ],
  },
  {
    student: {
      id: 'demo-s2',
      username: 'timur.7b',
      displayName: 'Тимур Белов',
      role: 'student',
      grade: '7 класс',
      classCode: 'DEMO-7B',
      createdAt: '2026-10-06T09:00:00Z',
    },
    attemptCount: 3,
    firstAccuracy: 67,
    latestAccuracy: 83,
    avgAccuracy: 78,
    deltaPct: 16,
    lastActiveAt: '2026-11-26T16:40:00Z',
    attempts: [
      {
        id: 'd-b1',
        userId: 'demo-s2',
        kind: 'diagnostic',
        passageId: 'pisa-diagnostic-v1',
        title: 'Входная диагностика',
        gradeLabel: '7 класс',
        correct: 4,
        total: 6,
        accuracyPct: 67,
        competencies: {
          retrieval: { correct: 1, total: 1 },
          interpretation: { correct: 2, total: 2 },
          evaluation: { correct: 1, total: 2 },
          noncontinuous: { correct: 0, total: 1 },
        },
        createdAt: '2026-10-14T11:00:00Z',
      },
      {
        id: 'd-b2',
        userId: 'demo-s2',
        kind: 'markup',
        passageId: 'g7-advanced-brain-myth',
        title: 'Миф о десяти процентах мозга',
        gradeLabel: '7 класс · Продвинутый',
        correct: 5,
        total: 6,
        accuracyPct: 83,
        createdAt: '2026-11-04T13:10:00Z',
      },
      {
        id: 'd-b3',
        userId: 'demo-s2',
        kind: 'pisa',
        passageId: 'g7-advanced-brain-myth',
        title: 'Миф о десяти процентах мозга',
        gradeLabel: '7 класс · Продвинутый',
        correct: 2,
        total: 2,
        accuracyPct: 100,
        competencies: {
          evaluation: { correct: 1, total: 1 },
          interpretation: { correct: 1, total: 1 },
        },
        createdAt: '2026-11-26T16:40:00Z',
      },
    ],
  },
  {
    student: {
      id: 'demo-s3',
      username: 'daria.7b',
      displayName: 'Дарья Крылова',
      role: 'student',
      grade: '7 класс',
      classCode: 'DEMO-7B',
      createdAt: '2026-10-08T09:00:00Z',
    },
    attemptCount: 3,
    firstAccuracy: 33,
    latestAccuracy: 67,
    avgAccuracy: 50,
    deltaPct: 34,
    lastActiveAt: '2026-11-25T18:05:00Z',
    attempts: [
      {
        id: 'd-c1',
        userId: 'demo-s3',
        kind: 'diagnostic',
        passageId: 'pisa-diagnostic-v1',
        title: 'Входная диагностика',
        gradeLabel: '7 класс',
        correct: 2,
        total: 6,
        accuracyPct: 33,
        competencies: {
          retrieval: { correct: 1, total: 1 },
          interpretation: { correct: 0, total: 2 },
          evaluation: { correct: 0, total: 2 },
          noncontinuous: { correct: 1, total: 1 },
        },
        createdAt: '2026-10-15T10:00:00Z',
      },
      {
        id: 'd-c2',
        userId: 'demo-s3',
        kind: 'markup',
        passageId: 'g5-advanced-city-birds',
        title: 'Почему городские птицы поют громче лесных',
        gradeLabel: '5 класс · Продвинутый',
        correct: 3,
        total: 6,
        accuracyPct: 50,
        createdAt: '2026-11-02T17:00:00Z',
      },
      {
        id: 'd-c3',
        userId: 'demo-s3',
        kind: 'markup',
        passageId: 'g5-advanced-city-birds',
        title: 'Почему городские птицы поют громче лесных',
        gradeLabel: '5 класс · Продвинутый',
        correct: 4,
        total: 6,
        accuracyPct: 67,
        createdAt: '2026-11-25T18:05:00Z',
      },
    ],
  },
];

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return '—';
  }
}

function formatFullDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

interface TrajectoryChartProps {
  attempts: ProgressAttempt[];
  title: string;
  subtitle: string;
}

const TrajectoryChart: React.FC<TrajectoryChartProps> = ({
  attempts,
  title,
  subtitle,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const recent = attempts.slice(-14);

  if (recent.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        <div className="mt-6 py-10 text-center bg-slate-50 border border-slate-200 rounded-lg">
          <p className="text-sm font-medium text-slate-700">
            Пока недостаточно данных для построения графика динамики
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Выполните разбор текста в банке заданий или пройдите диагностику — здесь появится кривая роста точности.
          </p>
        </div>
      </div>
    );
  }

  const width = 680;
  const height = 220;
  const padLeft = 40;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 32;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const points = recent.map((a, idx) => {
    const x =
      recent.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (recent.length - 1)) * innerW;
    const y = padTop + ((100 - a.accuracyPct) / 100) * innerH;
    return { x, y, attempt: a, index: idx };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints =
    points.length > 1
      ? `${points[0].x},${padTop + innerH} ${polylinePoints} ${
          points[points.length - 1].x
        },${padTop + innerH}`
      : '';

  const activePoint =
    hoveredIdx !== null && points[hoveredIdx]
      ? points[hoveredIdx]
      : points[points.length - 1];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>

        {activePoint && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
            <span className="text-slate-500">
              {formatShortDate(activePoint.attempt.createdAt)} ·{' '}
              {KIND_LABELS[activePoint.attempt.kind]}:{' '}
            </span>
            <span className="font-mono font-bold text-indigo-800 tabular-nums">
              {activePoint.attempt.accuracyPct}%
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-52 select-none"
          role="img"
          aria-label="График динамики точности по занятиям"
        >
          {[0, 25, 50, 75, 100].map((val) => {
            const y = padTop + ((100 - val) / 100) * innerH;
            return (
              <g key={val}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  strokeDasharray={val === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {val}%
                </text>
              </g>
            );
          })}

          {areaPoints && (
            <polygon points={areaPoints} fill="rgba(55, 48, 163, 0.08)" />
          )}

          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="#3730A3"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polylinePoints}
            />
          )}

          {points.map((p) => {
            const isSelected = activePoint?.index === p.index;
            return (
              <g key={p.attempt.id}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 6 : 4}
                  fill={isSelected ? '#3730A3' : '#FFFFFF'}
                  stroke="#3730A3"
                  strokeWidth="2.5"
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredIdx(p.index)}
                  onClick={() => setHoveredIdx(p.index)}
                />
                <text
                  x={p.x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  #{p.index + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

function computeCompetencyAggregates(attemptList: ProgressAttempt[]) {
  const totals: Record<CompetencyKey, { correct: number; total: number }> = {
    retrieval: { correct: 0, total: 0 },
    interpretation: { correct: 0, total: 0 },
    evaluation: { correct: 0, total: 0 },
    noncontinuous: { correct: 0, total: 0 },
  };

  attemptList.forEach((a) => {
    if (!a.competencies) return;
    COMPETENCY_KEYS.forEach((key) => {
      const entry = a.competencies?.[key];
      if (entry) {
        totals[key].correct += entry.correct;
        totals[key].total += entry.total;
      }
    });
  });

  return COMPETENCY_KEYS.map((key) => {
    const { correct, total } = totals[key];
    const pct = total > 0 ? Math.round((correct / total) * 100) : null;
    return { key, meta: COMPETENCY_META[key], correct, total, pct };
  });
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({
  mode,
  onOpenAuth,
  onNavigate,
}) => {
  const {
    user,
    authLoading,
    attempts,
    teacherName,
    classStudents,
    progressLoading,
    joinClass,
    logout,
  } = useAuth();

  const [kindFilter, setKindFilter] = useState<AttemptKind | 'all'>('all');
  const [classCodeInput, setClassCodeInput] = useState('');
  const [classJoinStatus, setClassJoinStatus] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [showDemoPreview, setShowDemoPreview] = useState(false);

  const isTeacherAnalyticsTab = mode === 'teacher-analytics';

  // Determine active dataset for teacher analytics (real vs explicit preview)
  const isShowingDemo =
    isTeacherAnalyticsTab &&
    showDemoPreview &&
    (user?.role !== 'teacher' || classStudents.length === 0);

  const activeRoster: StudentProgressSummary[] = isShowingDemo
    ? DEMO_CLASS_STUDENTS
    : classStudents;

  const filteredAttempts = useMemo(() => {
    const ordered = [...attempts].reverse();
    if (kindFilter === 'all') return ordered;
    return ordered.filter((a) => a.kind === kindFilter);
  }, [attempts, kindFilter]);

  const studentStats = useMemo(() => {
    if (attempts.length === 0) {
      return {
        avgAccuracy: null as number | null,
        deltaPct: null as number | null,
        uniquePassages: 0,
        diagnosticCount: 0,
      };
    }
    const avgAccuracy = Math.round(
      attempts.reduce((sum, a) => sum + a.accuracyPct, 0) / attempts.length
    );
    const deltaPct =
      attempts.length > 1
        ? attempts[attempts.length - 1].accuracyPct - attempts[0].accuracyPct
        : null;
    const uniquePassages = new Set(
      attempts.filter((a) => a.kind !== 'diagnostic').map((a) => a.passageId)
    ).size;
    const diagnosticCount = attempts.filter((a) => a.kind === 'diagnostic').length;
    return { avgAccuracy, deltaPct, uniquePassages, diagnosticCount };
  }, [attempts]);

  const studentCompetencyStats = useMemo(
    () => computeCompetencyAggregates(attempts),
    [attempts]
  );

  const teacherStats = useMemo(() => {
    const allClassAttempts = activeRoster
      .flatMap((s) => s.attempts)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const activeStudents = activeRoster.filter((s) => s.attemptCount > 0);
    const avgClassAccuracy =
      activeStudents.length > 0
        ? Math.round(
            activeStudents.reduce((sum, s) => sum + (s.avgAccuracy || 0), 0) /
              activeStudents.length
          )
        : null;

    const deltas = activeStudents
      .map((s) => s.deltaPct)
      .filter((d): d is number => d !== null);
    const avgDelta =
      deltas.length > 0
        ? Math.round(deltas.reduce((sum, d) => sum + d, 0) / deltas.length)
        : null;

    const classCompetencies = computeCompetencyAggregates(allClassAttempts);

    return {
      studentCount: activeRoster.length,
      totalAttempts: allClassAttempts.length,
      avgClassAccuracy,
      avgDelta,
      allClassAttempts,
      classCompetencies,
    };
  }, [activeRoster]);

  const filteredRoster = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return activeRoster;
    return activeRoster.filter(
      (s) =>
        s.student.displayName.toLowerCase().includes(q) ||
        s.student.grade.toLowerCase().includes(q)
    );
  }, [activeRoster, studentQuery]);

  const selectedStudent: StudentProgressSummary | null = useMemo(() => {
    if (!selectedStudentId) return null;
    return activeRoster.find((s) => s.student.id === selectedStudentId) || null;
  }, [activeRoster, selectedStudentId]);

  const handleJoinClassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClassJoinStatus(null);
    const res = await joinClass(classCodeInput);
    if (res.ok) {
      setClassJoinStatus('Класс успешно подключён.');
      setClassCodeInput('');
    } else {
      setClassJoinStatus(res.error || 'Ошибка подключения.');
    }
  };

  const handleCopyTeacherCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore
    }
  };

  if (authLoading) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-9 w-72 bg-slate-200/80 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl p-5" />
          ))}
        </div>
      </section>
    );
  }

  // TEACHER ANALYTICS TAB (for evaluating / monitoring all students in class)
  if (isTeacherAnalyticsTab) {
    const isRealTeacher = user?.role === 'teacher';

    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        <div className="rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-sky-700 text-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-sky-200 mb-1">
                {isRealTeacher
                  ? `Кабинет учителя · ${user.displayName}`
                  : 'Аналитика и мониторинг класса'}
              </p>
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
                Динамика и анализ всех учеников
              </h1>
              <p className="mt-1.5 text-sm text-indigo-100 leading-relaxed">
                Отслеживайте рост точности каждого ученика, сравнивайте результаты по 4 компетенциям и находите темы, требующие разбора.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isRealTeacher ? (
                <>
                  <div className="bg-white/15 border border-white/20 backdrop-blur-sm rounded-xl px-3.5 py-2 flex items-center gap-3">
                    <div className="text-xs">
                      <span className="text-indigo-100">Код класса: </span>
                      <span className="font-mono font-bold text-white">
                        {user.classCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyTeacherCode(user.classCode)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-900 bg-white hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span className="text-emerald-800">Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Код</span>
                        </>
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInviteModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-indigo-900 bg-white hover:bg-indigo-50 rounded-xl transition-colors whitespace-nowrap shadow-sm"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>QR-код и ссылка</span>
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-white/15 border border-white/25 hover:bg-white/25 rounded-xl transition-colors"
                  >
                    Выйти
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setInviteModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-indigo-900 bg-white hover:bg-indigo-50 rounded-xl transition-colors whitespace-nowrap shadow-sm"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>QR-код / ссылка ученикам</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register', 'teacher')}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-white/15 border border-white/25 hover:bg-white/25 rounded-xl transition-colors whitespace-nowrap"
                  >
                    Войти как учитель
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDemoPreview((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                      showDemoPreview
                        ? 'bg-amber-400 text-slate-900 border-amber-300'
                        : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    <span>
                      {showDemoPreview ? 'Скрыть пример отчёта' : 'Пример аналитики класса'}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Dedicated Teacher QR Generator Component for Current Class */}
        <TeacherQrGenerator
          classCode={isRealTeacher ? user.classCode : undefined}
          teacherName={isRealTeacher ? user.displayName : undefined}
          isTeacherAuthenticated={isRealTeacher}
          onOpenFullScreenModal={() => setInviteModalOpen(true)}
          onRegisterTeacher={() => onOpenAuth('register', 'teacher')}
        />

        {/* Prompt if teacher has 0 students OR visitor hasn't toggled preview */}
        {!isShowingDemo && (!isRealTeacher || classStudents.length === 0) ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6 shadow-sm">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-indigo-800 font-semibold text-sm">
                <GraduationCap className="w-5 h-5" />
                <span>
                  {isRealTeacher
                    ? 'В вашем классе пока нет подключённых учеников'
                    : 'Кабинет мониторинга для учителя'}
                </span>
              </div>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {isRealTeacher
                  ? `Покажите ученикам QR-код или отправьте ссылку выше (код класса ${user.classCode}). Как только ученик перейдёт и зарегистрируется, здесь автоматически появятся его динамика и анализ по 4 компетенциям.`
                  : 'Зарегистрируйтесь как учитель, чтобы получить персональный QR-код и ссылку для своего класса. Либо откройте общий QR-код для входа учеников или посмотрите пример отчёта.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!isRealTeacher && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register', 'teacher')}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-700 to-sky-600 hover:from-indigo-800 hover:to-sky-700 rounded-xl transition-all shadow-sm"
                  >
                    Создать кабинет учителя
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteModalOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>QR-код и ссылка для учеников</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setShowDemoPreview(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span>Посмотреть пример отчёта класса</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {isShowingDemo && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-amber-950 font-medium">
                  Демонстрационный пример отчёта (7 «Б» класс). После входа учителя и подключения учеников по коду здесь отобразятся ваши реальные данные.
                </p>
                <button
                  type="button"
                  onClick={() => setShowDemoPreview(false)}
                  className="text-xs font-semibold text-amber-900 underline shrink-0 self-start sm:self-center"
                >
                  Закрыть пример
                </button>
              </div>
            )}

            {/* 4 KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-indigo-200 rounded-2xl p-5 shadow-sm">
                <span className="text-xs font-medium text-indigo-700">Учеников в выборке</span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {teacherStats.studentCount}
                </div>
              </div>
              <div className="bg-white border border-sky-200 rounded-2xl p-5 shadow-sm">
                <span className="text-xs font-medium text-sky-700">Выполнено работ</span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {teacherStats.totalAttempts}
                </div>
              </div>
              <div className="bg-white border border-violet-200 rounded-2xl p-5 shadow-sm">
                <span className="text-xs font-medium text-violet-700">Средняя точность класса</span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {teacherStats.avgClassAccuracy !== null
                    ? `${teacherStats.avgClassAccuracy}%`
                    : '—'}
                </div>
              </div>
              <div className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-sm">
                <span className="text-xs font-medium text-emerald-700">Средний прирост точности</span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                  {teacherStats.avgDelta !== null
                    ? `${teacherStats.avgDelta > 0 ? '+' : ''}${teacherStats.avgDelta} п.п.`
                    : '—'}
                </div>
              </div>
            </div>

            {/* Class Trajectory + 4-Competency Gap Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8">
                <TrajectoryChart
                  attempts={teacherStats.allClassAttempts}
                  title="Общая динамика выполнения заданий в классе"
                  subtitle="Последовательные работы учеников по датам: виден рост средней точности"
                />
              </div>

              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Анализ класса по компетенциям
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Помогает увидеть западающие навыки у группы
                  </p>
                </div>

                <div className="space-y-4">
                  {teacherStats.classCompetencies.map(
                    ({ key, meta, correct, total, pct }) => {
                      const isWeak = pct !== null && pct < 60;
                      return (
                        <div key={key} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-800">
                              {meta.shortTitle}
                            </span>
                            <span
                              className={`font-mono font-semibold tabular-nums ${
                                isWeak ? 'text-amber-700' : 'text-slate-700'
                              }`}
                            >
                              {pct !== null ? `${pct}% (${correct}/${total})` : 'Нет данных'}
                            </span>
                          </div>
                          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                            <div
                              className={`h-full transition-all duration-300 ${
                                isWeak
                                  ? 'bg-amber-600'
                                  : pct !== null && pct >= 75
                                  ? 'bg-emerald-600'
                                  : 'bg-indigo-700'
                              }`}
                              style={{ width: `${pct !== null ? Math.max(pct, 6) : 0}%` }}
                            />
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            </div>

            {/* Individual Student Dynamics Roster */}
            {progressLoading && !isShowingDemo ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
                Загрузка списка учеников...
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Индивидуальная динамика всех учеников
                    </h2>
                    <p className="text-xs text-slate-500">
                      Нажмите на строку ученика, чтобы раскрыть его график роста и детали по заданиям
                    </p>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="Поиск по имени или классу"
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                        <th className="py-2.5 px-4 font-semibold">Ученик</th>
                        <th className="py-2.5 px-4 font-semibold">Класс</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Работ</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Старт → Сейчас</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Динамика</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Последняя работа</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredRoster.map((item) => {
                        const isSelected = selectedStudentId === item.student.id;
                        return (
                          <tr
                            key={item.student.id}
                            onClick={() =>
                              setSelectedStudentId(isSelected ? null : item.student.id)
                            }
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="py-3 px-4 font-semibold text-slate-900">
                              {item.student.displayName}
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              {item.student.grade}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                              {item.attemptCount}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                              {item.firstAccuracy !== null && item.latestAccuracy !== null
                                ? `${item.firstAccuracy}% → ${item.latestAccuracy}%`
                                : 'Нет работ'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">
                              {item.deltaPct === null ? (
                                <span className="text-slate-400">—</span>
                              ) : item.deltaPct > 0 ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                  <span>+{item.deltaPct} п.п.</span>
                                </span>
                              ) : item.deltaPct < 0 ? (
                                <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                                  <ArrowDownRight className="w-3.5 h-3.5" />
                                  <span>{item.deltaPct} п.п.</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate-600">
                                  <Minus className="w-3.5 h-3.5" />
                                  <span>0 п.п.</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500">
                              {item.lastActiveAt ? formatShortDate(item.lastActiveAt) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {selectedStudent && (
                  <div className="pt-4 border-t border-slate-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-slate-900">
                        Подробный анализ: {selectedStudent.student.displayName} (
                        {selectedStudent.student.grade})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSelectedStudentId(null)}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        Свернуть
                      </button>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-8">
                        <TrajectoryChart
                          attempts={selectedStudent.attempts}
                          title="Личная кривая точности ученика"
                          subtitle="Все попытки в диагностике и банке заданий"
                        />
                      </div>
                      <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                        <h4 className="text-sm font-bold text-slate-900">
                          Компетенции ученика
                        </h4>
                        {computeCompetencyAggregates(selectedStudent.attempts).map(
                          ({ key, meta, correct, total, pct }) => (
                            <div key={key} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-slate-800">
                                  {meta.shortTitle}
                                </span>
                                <span className="font-mono tabular-nums text-slate-600">
                                  {pct !== null ? `${pct}% (${correct}/${total})` : '—'}
                                </span>
                              </div>
                              <div className="h-2 w-full bg-white rounded-full overflow-hidden border border-slate-200">
                                <div
                                  className="h-full bg-indigo-700"
                                  style={{ width: `${pct !== null ? Math.max(pct, 6) : 0}%` }}
                                />
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <ClassInviteModal
          isOpen={inviteModalOpen}
          classCode={isRealTeacher ? user.classCode : undefined}
          teacherName={isRealTeacher ? user.displayName : undefined}
          onClose={() => setInviteModalOpen(false)}
          onCreateTeacherAccount={() => onOpenAuth('register', 'teacher')}
        />
      </section>
    );
  }

  // PERSONAL STUDENT PROFILE & DYNAMICS VIEW
  if (!user) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <User className="w-5 h-5 text-indigo-800" />
            <span>Личный дневник достижений</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Войдите или создайте профиль ученика, чтобы отслеживать динамику роста точности по всем разобранным текстам.
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth('register', 'student')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg transition-colors"
          >
            Войти или создать профиль
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-sky-700 text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-sky-200">
              Профиль ученика · {user.displayName} · {user.grade}
              {teacherName ? ` · Учитель: ${teacherName}` : ''}
            </p>
            <h1 className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-white">
              Мои достижения и динамика
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('bank')}
              className="px-4 py-2 text-xs sm:text-sm font-bold text-indigo-900 bg-white hover:bg-indigo-50 rounded-xl transition-colors whitespace-nowrap shadow-sm"
            >
              Открыть банк заданий
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-white/15 border border-white/25 hover:bg-white/25 rounded-xl transition-colors whitespace-nowrap"
            >
              Выйти
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-indigo-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-medium text-indigo-700">Средняя точность</span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {studentStats.avgAccuracy !== null ? `${studentStats.avgAccuracy}%` : '—'}
          </div>
        </div>
        <div className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-medium text-emerald-700">Динамика к первой попытке</span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {studentStats.deltaPct !== null
              ? `${studentStats.deltaPct > 0 ? '+' : ''}${studentStats.deltaPct} п.п.`
              : '—'}
          </div>
        </div>
        <div className="bg-white border border-sky-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-medium text-sky-700">Разобрано текстов</span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {studentStats.uniquePassages} из {READING_PASSAGES.length}
          </div>
        </div>
        <div className="bg-white border border-violet-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-medium text-violet-700">Пройдено диагностик</span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {studentStats.diagnosticCount}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <TrajectoryChart
            attempts={attempts}
            title="Динамика точности по занятиям"
            subtitle="Каждая точка — проверенный разбор текста, тест PISA или диагностика"
          />

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">
                Журнал выполненных заданий
              </h2>
              <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg self-start">
                {(
                  [
                    { id: 'all', label: 'Все' },
                    { id: 'markup', label: 'Разметка' },
                    { id: 'pisa', label: 'PISA' },
                    { id: 'diagnostic', label: 'Диагностика' },
                  ] as { id: AttemptKind | 'all'; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setKindFilter(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      kindFilter === tab.id
                        ? 'bg-white text-slate-900 font-semibold shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredAttempts.length === 0 ? (
              <div className="py-8 text-center bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <p className="text-sm text-slate-600">
                  Занятий в этой категории пока нет.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('bank')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg transition-colors"
                  >
                    <span>Перейти в банк заданий</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('diagnostic')}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    Пройти диагностику
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                      <th className="py-2.5 px-3.5 font-semibold">Дата</th>
                      <th className="py-2.5 px-3.5 font-semibold">Вид работы</th>
                      <th className="py-2.5 px-3.5 font-semibold">Материал</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Балл</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Точность</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredAttempts.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatFullDate(a.createdAt)}
                        </td>
                        <td className="py-2.5 px-3.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {KIND_LABELS[a.kind]}
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-900 font-medium">
                          {a.title}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-700">
                          {a.correct}/{a.total}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {a.accuracyPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Уровень по 4 компетенциям
            </h2>
            <div className="space-y-4">
              {studentCompetencyStats.map(({ key, meta, correct, total, pct }) => (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800">{meta.shortTitle}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {pct !== null ? `${pct}% (${correct}/${total})` : 'Нет данных'}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className={`h-full transition-all duration-300 ${
                        pct !== null && pct >= 75 ? 'bg-emerald-600' : 'bg-indigo-700'
                      }`}
                      style={{ width: `${pct !== null ? Math.max(pct, 6) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Подключение к классу учителя
            </h3>
            {user.classCode ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                Вы подключены к классу{' '}
                <span className="font-mono font-bold text-indigo-800">
                  {user.classCode}
                </span>
                {teacherName ? ` (${teacherName})` : ''}. Учитель видит вашу динамику.
              </p>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                Если учитель дал вам код класса, введите его ниже, чтобы делиться прогрессом.
              </p>
            )}

            <form onSubmit={handleJoinClassSubmit} className="flex gap-2">
              <input
                type="text"
                value={classCodeInput}
                onChange={(e) => setClassCodeInput(e.target.value.toUpperCase())}
                placeholder="Код класса"
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
              />
              <button
                type="submit"
                className="px-3 py-2 text-xs font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg transition-colors whitespace-nowrap"
              >
                Подключить
              </button>
            </form>

            {classJoinStatus && (
              <p className="text-xs font-medium text-indigo-800">{classJoinStatus}</p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};
