/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { DiagnosticView } from './components/DiagnosticView';
import { InstructionView } from './components/InstructionView';
import { Navbar } from './components/Navbar';
import { ProgressDashboard } from './components/ProgressDashboard';
import { TeacherToolkitView } from './components/TeacherToolkitView';
import { TextTrainer } from './components/TextTrainer';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppSection, GradeNumber, LevelId, UserRole } from './types/literacy';

interface InviteBannerProps {
  pendingJoinCode: string | null;
  pendingEntryStudent: boolean;
  inviteTeacherName: string | null;
  onClearPending: () => void;
  onOpenInviteAuth: (code?: string) => void;
}

const InviteCoordinator: React.FC<InviteBannerProps> = ({
  pendingJoinCode,
  pendingEntryStudent,
  inviteTeacherName,
  onClearPending,
  onOpenInviteAuth,
}) => {
  const { user, authLoading, joinClass } = useAuth();
  const [notice, setNotice] = useState<{
    type: 'success' | 'confirm';
    message: string;
    targetCode?: string;
  } | null>(null);
  const [handledInvite, setHandledInvite] = useState(false);

  useEffect(() => {
    if (authLoading || handledInvite) return;
    if (!pendingJoinCode && !pendingEntryStudent) return;

    setHandledInvite(true);

    if (!user) {
      onOpenInviteAuth(pendingJoinCode || undefined);
      return;
    }

    if (pendingJoinCode) {
      if (user.role === 'teacher') {
        onClearPending();
        return;
      }
      if (user.classCode === pendingJoinCode) {
        setNotice({
          type: 'success',
          message: `Вы уже подключены к классу ${pendingJoinCode}.`,
        });
        onClearPending();
        return;
      }
      if (!user.classCode) {
        joinClass(pendingJoinCode).then((res) => {
          if (res.ok) {
            setNotice({
              type: 'success',
              message: `Вы успешно подключены к классу ${pendingJoinCode}${
                inviteTeacherName ? ` (${inviteTeacherName})` : ''
              }!`,
            });
          }
          onClearPending();
        });
        return;
      }
      setNotice({
        type: 'confirm',
        message: `Вы перешли по приглашению в класс ${pendingJoinCode}${
          inviteTeacherName ? ` (${inviteTeacherName})` : ''
        }. Переключить ваш текущий класс (${user.classCode})?`,
        targetCode: pendingJoinCode,
      });
    } else {
      onClearPending();
    }
  }, [
    authLoading,
    handledInvite,
    pendingJoinCode,
    pendingEntryStudent,
    inviteTeacherName,
    user,
    joinClass,
    onClearPending,
    onOpenInviteAuth,
  ]);

  if (!notice) return null;

  return (
    <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-emerald-950">
        <span className="font-medium">{notice.message}</span>
        <div className="flex items-center gap-2 shrink-0">
          {notice.type === 'confirm' && notice.targetCode && (
            <button
              type="button"
              onClick={async () => {
                const code = notice.targetCode!;
                const res = await joinClass(code);
                if (res.ok) {
                  setNotice({
                    type: 'success',
                    message: `Класс обновлён: вы теперь в ${code}.`,
                  });
                } else {
                  setNotice(null);
                }
                onClearPending();
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
            >
              Подключиться к {notice.targetCode}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              onClearPending();
            }}
            className="px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 rounded-lg transition-colors"
          >
            {notice.type === 'confirm' ? 'Оставить текущий' : 'Закрыть'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('diagnostic');
  const [bankPassageId, setBankPassageId] = useState<string | undefined>(undefined);
  const [bankGrade, setBankGrade] = useState<GradeNumber | undefined>(undefined);
  const [bankLevel, setBankLevel] = useState<LevelId | undefined>(undefined);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('register');
  const [authModalRole, setAuthModalRole] = useState<UserRole>('student');
  const [authInviteCode, setAuthInviteCode] = useState<string>('');
  const [inviteTeacherName, setInviteTeacherName] = useState<string | null>(null);

  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(null);
  const [pendingEntryStudent, setPendingEntryStudent] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const joinParam = params.get('join');
    const entryParam = params.get('entry');

    if (joinParam) {
      const cleanedCode = joinParam.trim().toUpperCase().slice(0, 20);
      if (cleanedCode) {
        setPendingJoinCode(cleanedCode);
        setAuthInviteCode(cleanedCode);
        fetch(`/api/class-info/${encodeURIComponent(cleanedCode)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { found?: boolean; teacherName?: string } | null) => {
            if (data?.found && data.teacherName) {
              setInviteTeacherName(data.teacherName);
            }
          })
          .catch(() => {
            // Ignore optional lookup error
          });
      }
      window.history.replaceState({}, '', window.location.pathname);
    } else if (entryParam === 'student') {
      setPendingEntryStudent(true);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleOpenAuth = (mode: 'login' | 'register', role: UserRole = 'student') => {
    setAuthModalMode(mode);
    setAuthModalRole(role);
    setAuthModalOpen(true);
  };

  const handleOpenInviteAuth = (code?: string) => {
    if (code) setAuthInviteCode(code);
    setAuthModalMode('register');
    setAuthModalRole('student');
    setAuthModalOpen(true);
  };

  const handleOpenRecommendedPassage = (
    passageId: string,
    grade?: GradeNumber,
    level?: LevelId
  ) => {
    setBankPassageId(passageId);
    setBankGrade(grade);
    setBankLevel(level);
    setActiveSection('bank');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AuthProvider>
      <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-slate-900">
        <Navbar
          activeSection={activeSection}
          onNavigate={setActiveSection}
          onOpenAuth={handleOpenAuth}
        />

        <InviteCoordinator
          pendingJoinCode={pendingJoinCode}
          pendingEntryStudent={pendingEntryStudent}
          inviteTeacherName={inviteTeacherName}
          onClearPending={() => {
            setPendingJoinCode(null);
            setPendingEntryStudent(false);
          }}
          onOpenInviteAuth={handleOpenInviteAuth}
        />

        <main className="flex-1">
          {activeSection === 'diagnostic' && (
            <DiagnosticView
              onOpenRecommendedPassage={handleOpenRecommendedPassage}
              onOpenAuth={handleOpenAuth}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'guide' && (
            <InstructionView
              onNavigate={setActiveSection}
              onOpenAuth={handleOpenAuth}
            />
          )}

          {activeSection === 'bank' && (
            <TextTrainer
              initialPassageId={bankPassageId}
              initialGrade={bankGrade}
              initialLevel={bankLevel}
              onOpenAuth={handleOpenAuth}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'teacher-analytics' && (
            <ProgressDashboard
              mode="teacher-analytics"
              onOpenAuth={handleOpenAuth}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'methods' && <TeacherToolkitView />}

          {activeSection === 'profile' && (
            <ProgressDashboard
              mode="profile"
              onOpenAuth={handleOpenAuth}
              onNavigate={setActiveSection}
            />
          )}
        </main>

        <AuthModal
          isOpen={authModalOpen}
          initialMode={authModalMode}
          initialRole={authModalRole}
          initialClassCode={authInviteCode}
          inviteTeacherName={inviteTeacherName}
          onClose={() => {
            setAuthModalOpen(false);
            setAuthInviteCode('');
            setPendingJoinCode(null);
            setPendingEntryStudent(false);
          }}
        />

        <footer className="border-t border-slate-200 bg-white mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <div className="space-y-1">
              <p className="font-semibold text-slate-800">
                Смыслотека · Читательская грамотность 5–9 классов
              </p>
              <p>
                Диагностика уровня, банк заданий по уровням, аналитика динамики и банк методов.
              </p>
            </div>
            <nav aria-label="Навигация в подвале" className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => {
                  setActiveSection('diagnostic');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 transition-colors"
              >
                Диагностика
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('guide');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 transition-colors"
              >
                Инструкция
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('bank');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 transition-colors"
              >
                Банк заданий
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('teacher-analytics');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 transition-colors"
              >
                Учителям
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('methods');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 transition-colors"
              >
                Методы и приёмы
              </button>
            </nav>
          </div>
        </footer>
      </div>
    </AuthProvider>
  );
}
