import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type UserRole = 'student' | 'teacher';
export type AttemptKind = 'markup' | 'pisa' | 'diagnostic';
export type CompetencyKey =
  | 'retrieval'
  | 'interpretation'
  | 'evaluation'
  | 'noncontinuous';

export interface StoredUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  grade: string;
  classCode: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface ProgressAttempt {
  id: string;
  userId: string;
  kind: AttemptKind;
  passageId: string;
  title: string;
  gradeLabel: string;
  correct: number;
  total: number;
  accuracyPct: number;
  competencies?: Partial<Record<CompetencyKey, { correct: number; total: number }>>;
  createdAt: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  attempts: ProgressAttempt[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'smysloteka_db.json');

function ensureDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = { users: [], attempts: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  }
}

export function readDb(): DatabaseSchema {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
    };
  } catch {
    return { users: [], attempts: [] };
  }
}

export function writeDb(data: DatabaseSchema): void {
  ensureDbFile();
  const tmpPath = path.resolve(DATA_DIR, `smysloteka_db.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_FILE);
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export function generateClassCode(grade: string): string {
  const cleanGrade = grade.replace(/[^0-9А-ЯA-Z]/gi, '').slice(0, 3) || 'KL';
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${cleanGrade}-${suffix}`.toUpperCase();
}

export function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    grade: user.grade,
    classCode: user.classCode,
    createdAt: user.createdAt,
  };
}
