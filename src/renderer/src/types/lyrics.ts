export interface LyricsResponse {
  Body: LyricsBody;
}

export interface LyricsBody {
  Type: "Syllable";
  SongWriters: string[];
  StartTime: number;
  Content: LyricsContent[];
}

export interface LyricsContent {
  Type: "Vocal";
  OppositeAligned: boolean;
  Lead: LyricsLine;
  Background?: LyricsLine[];
}

export interface LyricsLine {
  StartTime: number;
  EndTime: number;
  Syllables: LyricsSyllable[];
}

export interface LyricsSyllable {
  Text: string;
  IsPartOfWord: boolean;
  StartTime: number;
  EndTime: number;
}
