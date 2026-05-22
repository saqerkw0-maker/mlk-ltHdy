export interface Question {
  id: string;
  text: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct: 'A' | 'B' | 'C' | 'D';
  category?: string;
  imageUrl?: string;
  audioUrl?: string;
}

export interface QuestionBank {
  id: string;
  name: string;
  questions: Question[];
  createdAt: number;
}

export interface Player {
  id: string;
  name: string;
  score: number;
  answeredAt?: number;
  lastAnswer?: string;
  isCorrect?: boolean;
  isFastest?: boolean;
  streak?: number;
  team?: 1 | 2;
}

export type SfxEvent = 'roundStart' | 'tick' | 'countdown' | 'correct' | 'wrong' | 'fastestReveal' | 'winner' | 'gameEnd';

export interface GameSettings {
  questionDuration: number;
  totalQuestions: number;
  competitionName: string;
  soundEnabled: boolean;
  sfxEnabled: boolean;
  soundVolume: number;
  customSfx: Partial<Record<SfxEvent, string>>;
  voiceStyle: 'gulf-energetic' | 'gulf-calm' | 'formal';
  speechEnabled: boolean;
  team1Name: string;
  team2Name: string;
  logoUrl: string;
  logoVisible: boolean;
  tikfinityWsUrl: string;
  gameMode: 'teams' | 'followers' | 'group-turn';
  showTikfinityBox?: boolean;
  showWebhookPanel?: boolean;
  shuffleQuestions?: boolean;
  shuffleAnswers?: boolean;
  interleaveBanks?: boolean;
  mergeBankIds?: string[];
}

export interface CompetitionRecord {
  id: string;
  date: number;
  gameMode: 'teams' | 'followers' | 'group-turn';
  competitionName: string;
  team1Name: string;
  team2Name: string;
  team1Score: number;
  team2Score: number;
  topPlayers: Array<{ name: string; score: number; team?: 1 | 2 }>;
  winner: string;
  questionsPlayed: number;
  totalQuestions: number;
}

export type GameScreen =
  | 'home'
  | 'settings'
  | 'question'
  | 'team-score'
  | 'leaderboard'
  | 'manage-questions'
  | 'final'
  | 'tiktok-guide'
  | 'tikfinity-connect'
  | 'history'
  | 'admin-users'
  | 'team-join';

export interface GameState {
  screen: GameScreen;
  currentQuestionIndex: number;
  questions: Question[];
  players: Map<string, Player>;
  answers: Map<string, { answer: string; answeredAt: number }>;
  questionStartTime: number;
  showingResult: boolean;
  settings: GameSettings;
}

export interface AnswerSubmission {
  playerName: string;
  answer: 'A' | 'B' | 'C' | 'D';
  timestamp: number;
  team?: 1 | 2;
}
