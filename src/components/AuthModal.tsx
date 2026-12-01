import React, { useEffect, useState } from 'react';
import { GraduationCap, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/literacy';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  initialRole?: UserRole;
  initialClassCode?: string;
  inviteTeacherName?: string | null;
  onClose: () => void;
}

const GRADE_OPTIONS = ['5 класс', '6 класс', '7 класс', '8 класс', '9 класс'];

const CYR_MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

function suggestUsername(name: string): string {
  const translit = name
    .toLowerCase()
    .trim()
    .split('')
    .map((ch) => (ch in CYR_MAP ? CYR_MAP[ch] : ch))
    .join('')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 28);
  return translit;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'register',
  initialRole = 'student',
  initialClassCode = '',
  inviteTeacherName = null,
  onClose,
}) => {
  const { login, register, joinClass } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [password, setPassword] = useState('');
  const [grade, setGrade] = useState('7 класс');
  const [classCode, setClassCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setRole(initialRole);
      if (initialClassCode) {
        setClassCode(initialClassCode.toUpperCase());
      }
      setError(null);
    }
  }, [isOpen, initialMode, initialRole, initialClassCode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    if (mode === 'login') {
      const res = await login({ username, password });
      if (!res.ok) {
        setSubmitting(false);
        setError(res.error || 'Не удалось войти.');
        return;
      }
      if (
        initialClassCode &&
        res.user?.role === 'student' &&
        res.user.classCode !== initialClassCode.toUpperCase() &&
        res.token
      ) {
        await joinClass(initialClassCode.toUpperCase(), res.token);
      }
      setSubmitting(false);
      onClose();
      return;
    }

    const res = await register({
      username,
      displayName,
      password,
      role,
      grade: role === 'teacher' ? '5–9 классы' : grade,
      classCode: classCode.trim() || undefined,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Не удалось создать профиль.');
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 sm:p-7 shadow-lg relative max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть окно входа"
          className="absolute top-4 right-4 w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <h2
          id="auth-modal-title"
          className="font-editorial text-2xl font-bold text-slate-900 pr-8"
        >
          {mode === 'login' ? 'Вход в Смыслотеку' : 'Регистрация профиля'}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-600">
          {mode === 'login'
            ? 'Войдите, чтобы продолжить занятия и видеть динамику достижений.'
            : 'Свободный вход для каждого ученика и учителя — создайте профиль за минуту.'}
        </p>

        {initialClassCode && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
            <span className="font-bold">Приглашение в класс {initialClassCode}</span>
            {inviteTeacherName ? ` · Учитель: ${inviteTeacherName}` : ''}. Код класса подставлен автоматически — завершите регистрацию или войдите в свой логин.
          </div>
        )}

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 p-1 bg-slate-100 border border-slate-200 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'register'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Создать профиль
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'login'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            У меня есть логин
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  Кто будет заниматься?
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`p-3 rounded-lg border text-left transition-colors flex items-center gap-2.5 ${
                      role === 'student'
                        ? 'bg-indigo-50 border-indigo-700 text-indigo-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <User className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Я ученик</div>
                      <div className="text-[11px] text-slate-500">5–9 класс</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('teacher')}
                    className={`p-3 rounded-lg border text-left transition-colors flex items-center gap-2.5 ${
                      role === 'teacher'
                        ? 'bg-indigo-50 border-indigo-700 text-indigo-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Я учитель</div>
                      <div className="text-[11px] text-slate-500">Мониторинг класса</div>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Имя и фамилия
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setDisplayName(nextName);
                    if (!usernameEdited && mode === 'register') {
                      const suggested = suggestUsername(nextName);
                      if (suggested) setUsername(suggested);
                    }
                  }}
                  placeholder={role === 'teacher' ? 'Например: Елена Смирнова' : 'Например: Артём Соколов'}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                />
              </div>

              {role === 'student' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="reg-grade"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Класс
                    </label>
                    <select
                      id="reg-grade"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-700"
                    >
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="reg-class-code"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Код класса (если есть)
                    </label>
                    <input
                      id="reg-class-code"
                      type="text"
                      value={classCode}
                      onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                      placeholder="Необязательно"
                      className="w-full px-3 py-2.5 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                    />
                  </div>
                </div>
              )}

              {role === 'teacher' && (
                <div>
                  <label
                    htmlFor="reg-teacher-code"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Свой код класса (необязательно — создастся автоматически)
                  </label>
                  <input
                    id="reg-teacher-code"
                    type="text"
                    value={classCode}
                    onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                    placeholder="Например: 7B-2026"
                    className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                  />
                </div>
              )}
            </>
          )}

          <div>
            <label
              htmlFor="auth-username"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Логин (латиницей или email)
            </label>
            <input
              id="auth-username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => {
                setUsernameEdited(true);
                setUsername(e.target.value);
              }}
              placeholder="artem.sokolov"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Пароль (от 6 символов)
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 disabled:opacity-50 rounded-lg transition-colors"
          >
            {submitting
              ? 'Подождите...'
              : mode === 'login'
              ? 'Войти'
              : 'Создать профиль и начать'}
          </button>
        </form>
      </div>
    </div>
  );
};
