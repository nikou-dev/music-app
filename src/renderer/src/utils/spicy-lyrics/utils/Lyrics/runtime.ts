import { Spring } from "../../modules/Spring.ts";

export interface SyllableLead {
  HTMLElement: HTMLElement;
  StartTime: number;
  EndTime: number;
  TotalTime: number;
  LetterGroup?: boolean;
  Letters?: Array<{
    HTMLElement: HTMLElement;
    StartTime: number;
    EndTime: number;
    AnimatorStore?: {
      Scale: Spring;
      YOffset: Spring;
      Glow: Spring;
    };
  }>;
  BGWord?: boolean;
  Dot?: boolean;
  Paced?: boolean;
  WordLetters?: number;
  AnimatorStore?:
    | any
    | {
        Scale: Spring;
        YOffset: Spring;
        Glow: Spring;
        Opacity?: Spring;
      };
  FlameGroup?: {
    Letters: NonNullable<SyllableLead["Letters"]>;
    StartTime: number;
    EndTime: number;
  };
  FlameOffset?: number;
}

export interface LyricsSyllable {
  HTMLElement: HTMLElement;
  StartTime: number;
  EndTime: number;
  TotalTime?: number;
  Status?: string;
  Syllables?: {
    Lead: SyllableLead[];
  };
  DotLine?: boolean;
  BGLine?: boolean;
  AnimatorStore?: {
    Glow: Spring;
  };
  AnimatedState?: "NotSung" | "Active" | "Sung";
  SungAt?: number;
  LeadEndTime?: number;
  Settling?: boolean;
}

export const LyricsObject = {
  Types: {
    Syllable: {
      Lines: [] as LyricsSyllable[],
    },
    Line: {
      Lines: [] as LyricsSyllable[],
    },
    Static: {
      Lines: [] as Array<{ HTMLElement: HTMLElement }>,
    },
  },
};

export let EarlySungBefore = -1;

export const SimpleLyricsMode_LetterEffectsStrengthConfig = {
  LongerThan: 1500,
  Longer: {
    Glow: 0.4,
    YOffset: 0.45,
    Scale: 1.103,
  },
  Shorter: {
    Glow: 0.285,
    YOffset: 0.1,
    Scale: 1.09,
  },
};

export const preHiddenDotLineMs = 500;

export function isBgPopActive(): boolean {
  return false;
}

export function isLyricsListMoving(): boolean {
  return false;
}

export function setOnNewElementMounted(_callback: () => void): void {}

export function syncDetachedBackgroundLines(_elements: HTMLElement[]): void {}

export function UpdateRomanizedRow(
  _element: HTMLElement,
  _position: number,
): void {}
