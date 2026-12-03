export type GameState =
  | 'MAIN_MENU'
  | 'LEVEL_SELECT'
  | 'INTRO_GRAFFITI'
  | 'COUNTDOWN'
  | 'PLAYING'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export type Difficulty = 'beginner' | 'easy' | 'normal' | 'hard';

export type PassageLanguage = 'en' | 'my';

export type LandmarkKind =
  | 'entrance'
  | 'department'
  | 'classroom'
  | 'library'
  | 'canteen'
  | 'dhammaHall'
  | 'sports'
  | 'pagoda'
  | 'exit';

export interface Landmark {
  id: string;
  distance: number; // meters from start (0 to trackLength)
  titleMy: string;
  titleEn: string;
  kind: LandmarkKind;
}

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  labelMy: string;
  trackLength: number;
  initialGuardGapMeters: number;
  guardBaseSpeed: number; // m/s at t=0
  guardAccel: number; // m/s^2
  guardMaxSpeed: number; // m/s cap
  description: string;
}

export interface GameStats {
  elapsedSeconds: number;
  playerDistance: number;
  guardDistance: number;
  playerSpeed: number; // m/s
  guardSpeed: number; // m/s
  wpm: number;
  peakWpm: number;
  accuracy: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  combo: number;
  maxCombo: number;
  passagesCleared: number;
  closestGap: number;
}
