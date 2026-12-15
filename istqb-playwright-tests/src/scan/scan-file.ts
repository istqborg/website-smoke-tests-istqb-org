import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { DocumentText } from '../support/document-content';

export interface ScanFetch {

  fetched: boolean;

  status: number | null;
  filename: string | null;
  sha256: string | null;
  bytes: number | null;

  delivery: 'tab' | 'download' | null;

  problems: string[];
  document?: DocumentText;
}

export interface ScanRow {
  label: string;

  key: string;
  textHref: string;
  iconHref: string | null;
  titleDownloadId: string | null;
  iconDownloadId: string | null;
  title: ScanFetch | null;

  icon: ScanFetch | null;

  pdfText?: string;
}

export interface ScanPage {
  slug: string;
  fetchedAt: string;

  pageOk: boolean;

  pageReached?: boolean;

  complete?: boolean;
  pageError?: string;
  finalUrl?: string;
  headingFound: boolean;
  rows: ScanRow[];
}

export interface ScanFile {
  version: 2;
  runKey: string;
  pages: Record<string, ScanPage>;
}

export const SCAN_DIR = '.scan';
export const SCAN_PATH = join(SCAN_DIR, 'scan.json');

export function loadScan(): ScanFile | null {
  if (!existsSync(SCAN_PATH)) return null;
  try {
    return JSON.parse(readFileSync(SCAN_PATH, 'utf8')) as ScanFile;
  } catch {
    return null;
  }
}

export function saveScan(scan: ScanFile): void {
  mkdirSync(dirname(SCAN_PATH), { recursive: true });
  writeFileSync(SCAN_PATH, JSON.stringify(scan, null, 1), 'utf8');
}

export function currentRunKey(): string {
  return `local-${process.pid}`;
}
