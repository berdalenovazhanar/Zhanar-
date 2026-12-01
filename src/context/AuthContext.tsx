import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AttemptKind,
  CompetencyKey,
  ProgressAttempt,
  StudentProgressSummary,
  UserProfile,
  UserRole,
} from '../types/literacy';

interface RegisterPayload {
  username: string;
  displayName: string;
  password: string;
  role: UserRole;
  grade: string;
  classCode?: string;
}

interface LoginPayload {
  username: string;
  password: string;
}

interface RecordAttemptPayload {
  kind: AttemptKind;
  passageId: string;
  title: string;
  gradeLabel: string;
  correct: number;
  total: number;
  competencies?: Partial<Record<CompetencyKey, { correct: number; total: number }>>;
}

interface AuthContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  attempts: ProgressAttempt[];
  teacherName: string | null;
  classStudents: StudentProgressSummary[];
  progressLoading: boolean;
  login: (payload: LoginPayload) => Promise<{ ok: boolean; error?: string; user?: UserProfile; token?: string }>;
  register: (payload: RegisterPayload) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  joinClass: (classCode: string, tokenOverride?: string) => Promise<{ ok: boolean; error?: string }>;
  recordAttempt: (payload: RecordAttemptPayload) => Promise<boolean>;
  refreshProgress: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [bearerToken, setBearerToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [attempts, setAttempts] = useState<ProgressAttempt[]>([]);
  const [teacherName, setTeacherName] = useState<string | null>(null);
  const [classStudents, setClassStudents] = useState<StudentProgressSummary[]>([]);
  const [progressLoading, setProgressLoading] = useState(false);

  const buildHeaders = useCallback(
    (tokenOverride?: string | null): Record<string, string> => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      const activeToken = tokenOverride ?? bearerToken;
      if (activeToken) {
        headers.Authorization = `Bearer ${activeToken}`;
      }
      return headers;
    },
    [bearerToken]
  );

  const fetchProgressForUser = useCallback(
    async (activeUser: UserProfile | null, tokenOverride?: string | null) => {
      if (!activeUser) {
        setAttempts([]);
        setTeacherName(null);
        setClassStudents([]);
        return;
      }

      setProgressLoading(true);
      try {
        const headers = buildHeaders(tokenOverride);
        const meRes = await fetch('/api/progress/me', {
          headers,
          credentials: 'include',
        });
        if (meRes.ok) {
          const meData = (await meRes.json()) as {
            attempts: ProgressAttempt[];
            teacherName: string | null;
          };
          setAttempts(meData.attempts || []);
          setTeacherName(meData.teacherName || null);
        }

        if (activeUser.role === 'teacher') {
          const classRes = await fetch('/api/teacher/class-progress', {
            headers,
            credentials: 'include',
          });
          if (classRes.ok) {
            const classData = (await classRes.json()) as {
              students: StudentProgressSummary[];
            };
            setClassStudents(classData.students || []);
          }
        } else {
          setClassStudents([]);
        }
      } catch {
        // Ignore transient fetch errors
      } finally {
        setProgressLoading(false);
      }
    },
    [buildHeaders]
  );

  useEffect(() => {
    let active = true;
    const initSession = async () => {
      try {
        const res = await fetch('/api/auth/me', {
          credentials: 'include',
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
        });
        if (res.ok && active) {
          const data = (await res.json()) as {
            user: UserProfile | null;
            token?: string;
          };
          if (data.user) {
            setUser(data.user);
            if (data.token) setBearerToken(data.token);
            await fetchProgressForUser(data.user, data.token || null);
          }
        }
      } catch {
        // Session check failed cleanly
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    initSession();
    return () => {
      active = false;
    };
  }, [fetchProgressForUser]);

  const login = async (
    payload: LoginPayload
  ): Promise<{ ok: boolean; error?: string; user?: UserProfile; token?: string }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: buildHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        user?: UserProfile;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.user) {
        return { ok: false, error: data.error || 'Не удалось выполнить вход.' };
      }
      setUser(data.user);
      setBearerToken(data.token || null);
      await fetchProgressForUser(data.user, data.token || null);
      return { ok: true, user: data.user, token: data.token };
    } catch {
      return { ok: false, error: 'Ошибка соединения с сервером.' };
    }
  };

  const register = async (
    payload: RegisterPayload
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: buildHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        user?: UserProfile;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.user) {
        return { ok: false, error: data.error || 'Не удалось создать профиль.' };
      }
      setUser(data.user);
      setBearerToken(data.token || null);
      await fetchProgressForUser(data.user, data.token || null);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Ошибка соединения с сервером.' };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: buildHeaders(),
        credentials: 'include',
      });
    } catch {
      // Ignore
    }
    setUser(null);
    setBearerToken(null);
    setAttempts([]);
    setTeacherName(null);
    setClassStudents([]);
  };

  const joinClass = async (
    classCode: string,
    tokenOverride?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!user && !tokenOverride) return { ok: false, error: 'Сначала войдите в профиль.' };
    try {
      const res = await fetch('/api/profile/join-class', {
        method: 'POST',
        headers: buildHeaders(tokenOverride),
        credentials: 'include',
        body: JSON.stringify({ classCode }),
      });
      const data = (await res.json()) as { user?: UserProfile; error?: string };
      if (!res.ok || !data.user) {
        return { ok: false, error: data.error || 'Не удалось обновить код класса.' };
      }
      setUser(data.user);
      await fetchProgressForUser(data.user, tokenOverride);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Ошибка соединения с сервером.' };
    }
  };

  const recordAttempt = async (payload: RecordAttemptPayload): Promise<boolean> => {
    if (!user) return false;
    try {
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: buildHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (!res.ok) return false;
      await fetchProgressForUser(user);
      return true;
    } catch {
      return false;
    }
  };

  const refreshProgress = async () => {
    await fetchProgressForUser(user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        attempts,
        teacherName,
        classStudents,
        progressLoading,
        login,
        register,
        logout,
        joinClass,
        recordAttempt,
        refreshProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
