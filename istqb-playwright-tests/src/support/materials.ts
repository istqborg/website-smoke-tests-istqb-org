import { readFileSync } from 'node:fs';
import { baselinePath } from '../env/targets.ts';

export function rowKey(label: string): string {
  return (
    label

      .replace(/(?<![A-Za-z])v\d+(?:\.\d+)*[a-z]?(?![A-Za-z0-9])/gi, '')

      .replace(/(?<![A-Za-z0-9])20\d\d(?![0-9])/g, '')

      .replace(/[-_]{2,}/g, (m) => m[0]!)
      .replace(/[-_.]+(?=\.[a-z0-9]{2,4}$)/i, '')
      .replace(/[\s_-]+$/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s+([-–—])\s*$/, '')
      .trim()
  );
}

export interface BaselineEntryV2 {
  filename: string;
  sha256: string;
  bytes: number;

  titleDownloadId: string | null;

  iconDownloadId: string | null;
}

export interface MaterialSpec {

  label: string;

  key: string;
  baseline: BaselineEntryV2;
}

export type RawBaseline = Record<string, Partial<BaselineEntryV2> & { filename: string; sha256: string; bytes: number }>;

let cache: RawBaseline | null = null;
function rawBaseline(): RawBaseline {

  cache ??= JSON.parse(readFileSync(baselinePath(), 'utf8')) as RawBaseline;
  return cache;
}

export function materialsFor(slug: string): MaterialSpec[] {
  return materialsFrom(rawBaseline(), slug);
}

export function materialsFrom(raw: RawBaseline, slug: string): MaterialSpec[] {
  const prefix = `${slug} :: `;
  const entries = Object.entries(raw)
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, v]) => ({
      label: k.slice(prefix.length),
      baseline: {
        filename: v.filename,
        sha256: v.sha256,
        bytes: v.bytes,
        titleDownloadId: v.titleDownloadId ?? null,
        iconDownloadId: v.iconDownloadId ?? null,
      },
    }));
  const keyCounts = new Map<string, number>();
  for (const e of entries) {
    const k = rowKey(e.label);
    keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
  }
  return entries
    .map((e) => {
      const stripped = rowKey(e.label);
      return { ...e, key: (keyCounts.get(stripped) ?? 0) > 1 ? e.label : stripped };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
}
