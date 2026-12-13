export interface Player {
  id: string;
  name: string;
}

export enum GamePhase {
  Start,
  PlayerSetup,
  Round,
  NGHintSetup,
  NGHintGM,
}

export enum NGMode {
  EASY = 'EASY',
  NORMAL = 'NORMAL',
  HARD = 'HARD',
  SUPER_HARD = '超HARD',
}

export enum NGGameModeType {
  STANDARD = 'STANDARD', // 通常モード（制限時間あり・自動お題）
  CUSTOM = 'CUSTOM',     // 制限時間なしモード（タイマーなし・ランダム抽選または自由お題）
}

export type UntimedQuestionSource = 'random' | 'custom';

export interface CustomNGQuestion {
  id: string;
  word: string;
  ngWords: string[];
}

export interface NGHintSettings {
  gameModeType: NGGameModeType;
  timeLimit: number;
  ngMode: NGMode;
  questionSource?: UntimedQuestionSource;
  customQuestions?: CustomNGQuestion[];
}

export enum NGHintStatus {
  Setup,
  Ready,
  Playing,
  Paused,
  Finished,
}

export interface NGHintState {
  gameModeType: NGGameModeType;
  questionSource: UntimedQuestionSource;
  timeLimit: number;
  remainingTime: number;
  elapsedTime: number;
  score: number;
  currentWord: string;
  currentNGWords: string[];
  ngMode: NGMode;
  usedWords: string[];
  customQuestions: CustomNGQuestion[];
  currentQuestionIndex: number;
  status: NGHintStatus;
  isWordHidden: boolean;
}

export enum RoundPhase {
  Loading,
  GuesserSelection,
  GuesserConfirmation,
  WordSelection,
  ClueThinking,
  ClueInput,
  Guessing,
  Result,
  Error,
}