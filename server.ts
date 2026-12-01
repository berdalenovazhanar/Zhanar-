import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  generateClassCode,
  hashPassword,
  readDb,
  sanitizeUser,
  verifyPassword,
  writeDb,
  type AttemptKind,
  type CompetencyKey,
  type ProgressAttempt,
  type StoredUser,
  type UserRole,
} from './server/store.ts';

const PORT =
  process.env.NODE_ENV === 'production'
    ? Number(process.env.PORT) || 3000
    : 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const SESSION_COOKIE_NAME = 'smysloteka_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface SessionPayload {
  uid: string;
  role: UserRole;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  currentUser?: StoredUser;
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as SessionPayload;
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      out[key] = decodeURIComponent(val);
    }
  });
  return out;
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function setSessionCookie(res: Response, token: string, req: Request): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(res: Response, req: Request): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function verifySameOriginOrHeader(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const xRequestedWith = req.headers['x-requested-with'];
  if (xRequestedWith === 'XMLHttpRequest') {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      if (parsedOrigin.host === host) {
        next();
        return;
      }
    } catch {
      // fall through to 403
    }
  }
  res.status(403).json({ error: 'Запрос отклонён проверкой источника.' });
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    res.status(401).json({ error: 'Необходима авторизация.' });
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === payload.uid);
  if (!user) {
    res.status(401).json({ error: 'Профиль не найден.' });
    return;
  }
  req.currentUser = user;
  next();
}

const VALID_COMPETENCIES: CompetencyKey[] = [
  'retrieval',
  'interpretation',
  'evaluation',
  'noncontinuous',
];

const VALID_KINDS: AttemptKind[] = ['markup', 'pisa', 'diagnostic'];

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));
  app.use('/api', verifySameOriginOrHeader);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public invite base URL configuration (helps QR codes target the public shared URL when available)
  app.get('/api/invite-config', async (req, res) => {
    const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim() || req.protocol || 'https';
    const hostHeader = ((req.headers['x-forwarded-host'] as string | undefined) || req.headers.host || '').split(',')[0].trim();
    const requestOrigin = hostHeader ? `${proto}://${hostHeader}` : (process.env.APP_URL || '');
    const appUrl = (process.env.APP_URL || requestOrigin || '').replace(/\/+$/, '');
    const configuredPublicUrl = (process.env.PUBLIC_APP_URL || process.env.SHARED_APP_URL || '').replace(/\/+$/, '');

    const currentOrigin = (requestOrigin || appUrl).replace(/\/+$/, '');
    const isPreviewDevHost = /^https?:\/\/ais-dev-/i.test(currentOrigin);

    let sharedOrigin = configuredPublicUrl;
    if (!sharedOrigin && isPreviewDevHost) {
      sharedOrigin = currentOrigin.replace(/^(https?:\/\/)ais-dev-/i, '$1ais-pre-');
    }

    let sharedOriginLive = false;
    if (sharedOrigin) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 1500);
        const probe = await fetch(`${sharedOrigin}/api/health`, {
          method: 'GET',
          signal: controller.signal,
        });
        clearTimeout(timer);
        sharedOriginLive = probe.ok;
      } catch {
        sharedOriginLive = false;
      }
    }

    res.json({
      currentOrigin,
      sharedOrigin: sharedOrigin || null,
      isPreviewDevHost,
      sharedOriginLive,
      configuredPublicUrl: configuredPublicUrl || null,
    });
  });

  // Register student or teacher
  app.post('/api/auth/register', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role: UserRole = body.role === 'teacher' ? 'teacher' : 'student';
    const grade = typeof body.grade === 'string' ? body.grade.trim().slice(0, 12) : '7 класс';
    const rawClassCode =
      typeof body.classCode === 'string'
        ? body.classCode.trim().toUpperCase().slice(0, 20)
        : '';

    if (username.length < 3 || username.length > 40 || !/^[a-z0-9._@-]+$/i.test(username)) {
      res.status(400).json({
        error: 'Логин должен содержать от 3 до 40 символов (латинские буквы, цифры, точка, дефис или @).',
      });
      return;
    }
    if (displayName.length < 2 || displayName.length > 60) {
      res.status(400).json({ error: 'Укажите имя и фамилию (от 2 до 60 символов).' });
      return;
    }
    if (password.length < 6 || password.length > 72) {
      res.status(400).json({ error: 'Пароль должен содержать от 6 до 72 символов.' });
      return;
    }

    const db = readDb();
    if (db.users.some((u) => u.username === username)) {
      res.status(409).json({ error: 'Пользователь с таким логином уже зарегистрирован.' });
      return;
    }

    let assignedClassCode = '';
    if (role === 'teacher') {
      assignedClassCode = rawClassCode || generateClassCode(grade);
      while (db.users.some((u) => u.role === 'teacher' && u.classCode === assignedClassCode)) {
        assignedClassCode = generateClassCode(grade);
      }
    } else if (rawClassCode) {
      const teacherExists = db.users.some(
        (u) => u.role === 'teacher' && u.classCode === rawClassCode
      );
      if (!teacherExists) {
        res.status(400).json({
          error: 'Указанный код класса не найден. Оставьте поле пустым или уточните код у учителя.',
        });
        return;
      }
      assignedClassCode = rawClassCode;
    }

    const { hash, salt } = hashPassword(password);
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      username,
      displayName,
      role,
      grade: grade || (role === 'teacher' ? '5–9 классы' : '7 класс'),
      classCode: assignedClassCode,
      passwordHash: hash,
      salt,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    writeDb(db);

    const token = signToken({
      uid: newUser.id,
      role: newUser.role,
      exp: Date.now() + SESSION_TTL_MS,
    });
    setSessionCookie(res, token, req);
    res.status(201).json({
      user: sanitizeUser(newUser),
      token,
    });
  });

  // Login
  app.post('/api/auth/login', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Введите логин и пароль.' });
      return;
    }

    const db = readDb();
    const user = db.users.find((u) => u.username === username);
    if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
      res.status(401).json({ error: 'Неверный логин или пароль.' });
      return;
    }

    const token = signToken({
      uid: user.id,
      role: user.role,
      exp: Date.now() + SESSION_TTL_MS,
    });
    setSessionCookie(res, token, req);
    res.json({
      user: sanitizeUser(user),
      token,
    });
  });

  // Logout
  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  // Current user session
  app.get('/api/auth/me', (req, res) => {
    const token = extractToken(req);
    const payload = token ? verifyToken(token) : null;
    if (!payload) {
      res.json({ user: null });
      return;
    }
    const db = readDb();
    const user = db.users.find((u) => u.id === payload.uid);
    if (!user) {
      res.json({ user: null });
      return;
    }
    res.json({ user: sanitizeUser(user), token });
  });

  // Public lookup of class code to display teacher name on invite screen
  app.get('/api/class-info/:code', (req, res) => {
    const rawCode = typeof req.params.code === 'string' ? req.params.code.trim().toUpperCase().slice(0, 20) : '';
    if (!rawCode) {
      res.status(400).json({ found: false });
      return;
    }
    const db = readDb();
    const teacher = db.users.find(
      (u) => u.role === 'teacher' && u.classCode === rawCode
    );
    if (!teacher) {
      res.json({ found: false, classCode: rawCode });
      return;
    }
    res.json({
      found: true,
      classCode: teacher.classCode,
      teacherName: teacher.displayName,
    });
  });

  // Student joins or updates teacher's class code
  app.post('/api/profile/join-class', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    if (user.role !== 'student') {
      res.status(403).json({ error: 'Присоединиться к коду класса может только профиль ученика.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const classCode =
      typeof body.classCode === 'string' ? body.classCode.trim().toUpperCase().slice(0, 20) : '';

    const db = readDb();
    if (classCode) {
      const teacher = db.users.find(
        (u) => u.role === 'teacher' && u.classCode === classCode
      );
      if (!teacher) {
        res.status(404).json({ error: 'Класс с таким кодом не найден. Проверьте код у учителя.' });
        return;
      }
    }

    const idx = db.users.findIndex((u) => u.id === user.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Пользователь не найден.' });
      return;
    }
    db.users[idx].classCode = classCode;
    writeDb(db);
    res.json({ user: sanitizeUser(db.users[idx]) });
  });

  // Record a learning progress attempt (markup, pisa, diagnostic)
  app.post('/api/progress', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    const body = req.body as Record<string, unknown>;
    const kind = body.kind as AttemptKind;
    const passageId = typeof body.passageId === 'string' ? body.passageId.trim().slice(0, 80) : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const gradeLabel =
      typeof body.gradeLabel === 'string' ? body.gradeLabel.trim().slice(0, 30) : user.grade;
    const correct = typeof body.correct === 'number' ? Math.floor(body.correct) : -1;
    const total = typeof body.total === 'number' ? Math.floor(body.total) : 0;

    if (!VALID_KINDS.includes(kind) || !passageId || !title) {
      res.status(400).json({ error: 'Некорректные данные результата.' });
      return;
    }
    if (total <= 0 || total > 100 || correct < 0 || correct > total) {
      res.status(400).json({ error: 'Некорректные числовые показатели точности.' });
      return;
    }

    let safeCompetencies:
      | Partial<Record<CompetencyKey, { correct: number; total: number }>>
      | undefined;

    if (body.competencies && typeof body.competencies === 'object' && !Array.isArray(body.competencies)) {
      const rawMap = body.competencies as Record<string, unknown>;
      safeCompetencies = {};
      for (const key of VALID_COMPETENCIES) {
        const entry = rawMap[key];
        if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
          const e = entry as Record<string, unknown>;
          const c = typeof e.correct === 'number' ? Math.floor(e.correct) : -1;
          const t = typeof e.total === 'number' ? Math.floor(e.total) : 0;
          if (t > 0 && t <= 50 && c >= 0 && c <= t) {
            safeCompetencies[key] = { correct: c, total: t };
          }
        }
      }
    }

    const attempt: ProgressAttempt = {
      id: crypto.randomUUID(),
      userId: user.id,
      kind,
      passageId,
      title,
      gradeLabel,
      correct,
      total,
      accuracyPct: Math.round((correct / total) * 100),
      competencies: safeCompetencies,
      createdAt: new Date().toISOString(),
    };

    const db = readDb();
    db.attempts.push(attempt);
    writeDb(db);

    res.status(201).json({ attempt });
  });

  // Get personal progress history
  app.get('/api/progress/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    const db = readDb();
    const myAttempts = db.attempts
      .filter((a) => a.userId === user.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    let teacherName: string | null = null;
    if (user.role === 'student' && user.classCode) {
      const teacher = db.users.find(
        (u) => u.role === 'teacher' && u.classCode === user.classCode
      );
      teacherName = teacher ? teacher.displayName : null;
    }

    res.json({
      attempts: myAttempts,
      teacherName,
    });
  });

  // Get teacher's class monitoring dynamics (strictly scoped to teacher's own classCode)
  app.get('/api/teacher/class-progress', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    if (user.role !== 'teacher') {
      res.status(403).json({ error: 'Доступно только для профиля учителя.' });
      return;
    }

    const db = readDb();
    const students = db.users.filter(
      (u) => u.role === 'student' && u.classCode === user.classCode
    );

    const studentSummaries = students.map((student) => {
      const studentAttempts = db.attempts
        .filter((a) => a.userId === student.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

      const firstAccuracy =
        studentAttempts.length > 0 ? studentAttempts[0].accuracyPct : null;
      const latestAccuracy =
        studentAttempts.length > 0
          ? studentAttempts[studentAttempts.length - 1].accuracyPct
          : null;
      const avgAccuracy =
        studentAttempts.length > 0
          ? Math.round(
              studentAttempts.reduce((sum, a) => sum + a.accuracyPct, 0) /
                studentAttempts.length
            )
          : null;
      const deltaPct =
        firstAccuracy !== null && latestAccuracy !== null && studentAttempts.length > 1
          ? latestAccuracy - firstAccuracy
          : null;

      return {
        student: sanitizeUser(student),
        attemptCount: studentAttempts.length,
        firstAccuracy,
        latestAccuracy,
        avgAccuracy,
        deltaPct,
        lastActiveAt:
          studentAttempts.length > 0
            ? studentAttempts[studentAttempts.length - 1].createdAt
            : null,
        attempts: studentAttempts,
      };
    });

    res.json({
      classCode: user.classCode,
      students: studentSummaries,
    });
  });

  // Vite / Static Asset Mounting
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smysloteka server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
