export type AppSection =
  | 'diagnostic'
  | 'guide'
  | 'bank'
  | 'teacher-analytics'
  | 'methods'
  | 'profile';

export type UserRole = 'student' | 'teacher';

export type AttemptKind = 'markup' | 'pisa' | 'diagnostic';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  grade: string;
  classCode: string;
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

export interface StudentProgressSummary {
  student: UserProfile;
  attemptCount: number;
  firstAccuracy: number | null;
  latestAccuracy: number | null;
  avgAccuracy: number | null;
  deltaPct: number | null;
  lastActiveAt: string | null;
  attempts: ProgressAttempt[];
}

export type GradeNumber = 5 | 6 | 7 | 8 | 9;

export type LevelId = 'basic' | 'advanced' | 'expert';

export type SemanticRole = 'thesis' | 'fact' | 'opinion' | 'cause';

export type CompetencyKey =
  | 'retrieval'
  | 'interpretation'
  | 'evaluation'
  | 'noncontinuous';

export interface TextSentence {
  id: string;
  paragraphIndex: number;
  text: string;
  correctRole: SemanticRole;
  explanation: string;
}

export interface TextDataTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface ComprehensionQuestion {
  id: string;
  competency: CompetencyKey;
  competencyLabel: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  evidenceSentenceId: string;
}

export interface ReadingPassage {
  id: string;
  title: string;
  grade: GradeNumber;
  gradeLabel: string;
  level: LevelId;
  levelLabel: string;
  genre: string;
  readingMinutes: number;
  skillFocus: string;
  preReadingPrompt: string;
  paragraphHints: string[];
  sentences: TextSentence[];
  dataTable?: TextDataTable;
  questions: ComprehensionQuestion[];
}

export interface DiagnosticQuestion {
  id: string;
  competency: CompetencyKey;
  competencyLabel: string;
  gradeTag: string;
  excerptTitle: string;
  excerptBody: string;
  miniTable?: {
    headers: string[];
    rows: string[][];
  };
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DiagnosticResult {
  completedAt: string;
  scores: Record<CompetencyKey, { correct: number; total: number }>;
  totalCorrect: number;
  totalQuestions: number;
}

export type MethodStage = 'pre' | 'while' | 'post';

export interface TeachingMethod {
  id: string;
  title: string;
  stage: MethodStage;
  stageLabel: string;
  grades: string;
  goal: string;
  summary: string;
  steps: string[];
  examplePrompt: string;
  copyTemplate: string;
}

export interface RubricLevel {
  score: number;
  label: string;
  descriptor: string;
}

export interface RubricCriterion {
  id: string;
  title: string;
  description: string;
  levels: RubricLevel[];
}
