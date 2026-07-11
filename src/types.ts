export type Skill = "listening" | "reading" | "vocabulary" | "grammar";
export type Topic =
  | "travel"
  | "appointment"
  | "work"
  | "health"
  | "shopping"
  | "housing"
  | "transport"
  | "school"
  | "daily life"
  | "weather";

export type LegalSource = {
  legalStatus: "original" | "official-public-sample-reference";
  provider: "Original" | "Goethe-Institut" | "telc" | "OSD";
  url: string;
  licenseNote: string;
};

export type Question = {
  id: string;
  type: "multiple-choice" | "matching" | "note-completion" | "true-false" | "finding-information";
  prompt: string;
  options: string[];
  answer: string;
  explanationZh: string;
  explanationEn: string;
  diagnosis: "vocabulary" | "detail listening" | "main idea" | "grammar" | "time management";
};

export type ListeningExercise = {
  id: string;
  skill: "listening";
  level: "A2";
  title: string;
  topic: Topic;
  format: "phone-message" | "announcement" | "dialogue" | "note-completion";
  transcript: string;
  keyPhrases: string[];
  vocabulary: string[];
  source: LegalSource;
  questions: Question[];
};

export type ReadingExercise = {
  id: string;
  skill: "reading";
  level: "A2";
  title: string;
  topic: Topic;
  textType: "sign" | "email" | "ad" | "notice" | "schedule" | "form";
  text: string;
  markedVocabulary: string[];
  source: LegalSource;
  questions: Question[];
};

export type VocabCard = {
  id: string;
  word: string;
  article?: string;
  meaningZh: string;
  meaningEn: string;
  example: string;
  pronunciation: string;
  tags: Topic[];
};

export type GrammarLesson = {
  id: string;
  title: string;
  focus: string;
  explanationZh: string;
  examples: string[];
  quiz: Question[];
};

export type MockExam = {
  id: string;
  title: string;
  durationMinutes: number;
  sections: { skill: "listening" | "reading"; exerciseIds: string[] }[];
};

export type ProgressState = {
  startedOn: string;
  streak: number;
  minutesToday: number;
  skillAttempts: Record<Skill, { correct: number; total: number }>;
  completedExerciseIds: string[];
  vocabBoxes: Record<string, { box: number; due: string; lastReviewed?: string; correct?: number; total?: number }>;
  collectedGameWords: string[];
  lastView: string;
  lastExerciseBySkill: Partial<Record<"listening" | "reading", string>>;
  exerciseMemory: Record<string, { attempts: number; correct: number; lastAnswer: string; lastSeen: string }>;
  studyLog: { at: string; skill: Skill; correct: boolean; itemId?: string }[];
};
