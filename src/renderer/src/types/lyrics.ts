export interface LyricsResponse {
  Body: LyricsBody;
}

export interface LyricsBody {
  Type: "Syllable";
  SongWriters: string[];
  StartTime: number;
  Content: LyricsContent[];
  source?: "spicy_lyrics" | "apple_music" | "spotify";
  UploadAttribution?: SpicyLyricsUploadAttribution;
}

export interface SpicyLyricsContributor {
  id: string;
  username: string;
  avatar: string;
  hasProfileBanner: boolean;
  url: string;
}

export interface SpicyLyricsUploadAttribution {
  Uploader: SpicyLyricsContributor;
  Maker: SpicyLyricsContributor;
}

export interface SpicyLyricsUploader {
  id: string;
  username: string;
  avatar: string;
  profileUrl: string;
}

export type LyricsUploader =
  | {
      source: "spicy_lyrics";
      UploadAttribution: SpicyLyricsUploadAttribution;
    }
  | {
      source: "apple_music" | "spotify";
    };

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
