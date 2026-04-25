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
}

export interface GameSettings {
  questionDuration: number;
  totalQuestions: number;
  competitionName: string;
  soundEnabled: boolean;
}

export type GameScreen =
  | 'home'
  | 'settings'
  | 'question'
  | 'result'
  | 'leaderboard'
  | 'manage-questions'
  | 'final';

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
}
