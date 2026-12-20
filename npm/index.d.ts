// Types for the afterscroll library. The summary is large and changes as cards are added, so it is
// typed loosely here; its fields are listed in the README of https://github.com/salmanfaraj06/afterscroll.

/** Paths to an Instagram export: a zip, several zip parts of one export, or one unzipped folder. */
export type ExportPaths = string | string[];

export interface Progress { step: 'files' | 'messages'; done: number; total: number }

/** Afterscroll's raw read of an export: every record it uses, not yet counted. */
export interface RawExport {
  format: 'json' | 'html';
  username: string;
  fullName: string;
  me: string;
  exportedAt: number;
  threads: { title: string; participants: string[]; messages: unknown[] }[];
  [key: string]: unknown;
}

export interface YearCount { year: number; n: number }

/** Every number the story cards use, for one year. JSON-safe. */
export interface Summary {
  year: number;
  tz: string;
  days: number;
  partialLast: boolean;
  profile: { username: string; name: string; bio: string; followers: number; following: number; newFollows: number; newFollowers: number; [key: string]: unknown };
  totals: Record<string, number>;
  monthly: { m: string; likes: number; dms: number; stories: number; saved: number; all: number }[];
  hourly: { h: number; all: number; dms: number; likes: number }[];
  weekday: { d: string; n: number }[];
  peakHour: number;
  quietHour: number;
  nightShare: number;
  dmDaily: number[];
  threads: { name: string; group: boolean; total: number; sent: number; received: number; [key: string]: unknown }[];
  emoji: { dm: { e: string; count: number }[]; [key: string]: unknown };
  words: { w: string; count: number }[];
  [key: string]: unknown;
}

export interface Highlights {
  year: number;
  username: string | null;
  partialYear: boolean;
  cards: number;
  type: { name: string; also: string | null; line: string } | null;
  textingAge: { age: number; generation: string; title: string } | null;
  likes: number;
  likesPerDay: number;
  reelShare: number;
  messages: { total: number; sent: number; received: number; chats: number } | null;
  topChat: { name: string; share: number; group: boolean } | null;
  streak: { name: string; days: number } | null;
  emoji: string[];
  words: string[];
  peakHour: number;
  nightShare: number;
  loudestMonth: string | null;
  topCreator: { handle: string; likes: number } | null;
  saved: number;
  posts: number;
  stories: number;
  unfollowed: number;
}

export interface WrappedOptions {
  /** Default: the latest year with enough activity. */
  year?: number;
  /** IANA time zone for hours and days. Default: this machine's. */
  tz?: string;
  /** Friends' names as initials; no quoted messages, searches, places or bio in the link. */
  private?: boolean;
  /** Where the link points. Default https://afterscroll.fyi/ */
  base?: string;
  onProgress?: (p: Progress) => void;
}

export interface Wrapped {
  year: number;
  years: number[];
  tz: string;
  summary: Summary;
  highlights: Highlights;
  overview: string;
  /** https://afterscroll.fyi/#w=… — about 4,000 characters; the data after # never reaches a server. */
  link: string;
  /** An HTML page with a Play button holding the link. */
  page: string;
}

/** Read the export, pick the year, and build everything in one call. */
export function wrapped(inputs: ExportPaths, options?: WrappedOptions): Promise<Wrapped>;
export function readExport(inputs: ExportPaths, options?: { onProgress?: (p: Progress) => void }): Promise<RawExport>;
export function yearsIn(raw: RawExport, options?: { tz?: string; min?: number }): YearCount[];
export function summarize(raw: RawExport, options?: { year?: number; tz?: string }): Summary;
export function highlights(summary: Summary): Highlights;
export function overview(summary: Summary): string;
export function wrappedPage(link: string, year: number): string;
export function linkFor(summary: Summary, options?: { base?: string; private?: boolean }): Promise<string>;
export function payloadOf(summary: Summary, options?: { private?: boolean }): Summary;
export function encodeLink(payload: unknown): Promise<string>;
export function decodeLink(encoded: string): Promise<Summary>;
export function openExport(inputs: ExportPaths): Promise<unknown>;

export class ExportError extends Error {
  code: 'empty' | 'unknown' | 'media_only' | 'html' | 'thin' | 'year' | string;
}

export const MESSAGES: Record<string, string>;
