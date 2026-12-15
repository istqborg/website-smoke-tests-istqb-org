import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type TargetName = 'prod' | 'dev';

export const TARGET_NAMES: readonly TargetName[] = ['prod', 'dev'];

export const DEFAULT_TARGET: TargetName = 'prod';

export interface Target {
  readonly name: TargetName;

  readonly baseUrl: string;

  readonly baseline: string;

  readonly paths: Readonly<Record<string, string>>;

  readonly absent: readonly string[];
}

const here = dirname(fileURLToPath(import.meta.url));

export const REPO_ROOT = join(here, '..', '..');

function isTargetName(value: string): value is TargetName {
  return (TARGET_NAMES as readonly string[]).includes(value);
}

export function resolveTargetName(raw: string | undefined = process.env.TARGET_ENV): TargetName {
  const name = (raw ?? '').trim().toLowerCase() || DEFAULT_TARGET;
  if (isTargetName(name)) return name;
  throw new Error(`TARGET_ENV="${raw}" is not one of: ${TARGET_NAMES.join(', ')}`);
}

const cache = new Map<TargetName, Target>();

export function loadTarget(name: TargetName): Target {
  const hit = cache.get(name);
  if (hit) return hit;
  const file = join(REPO_ROOT, 'config', 'targets', `${name}.json`);
  const raw = JSON.parse(readFileSync(file, 'utf8')) as Partial<Omit<Target, 'name'>>;
  const problems: string[] = [];
  if (typeof raw.baseUrl !== 'string' || !/^https?:\/\/[^/]+$/.test(raw.baseUrl.replace(/\/+$/, ''))) {
    problems.push('baseUrl must be an origin such as https://example.org');
  }
  if (typeof raw.baseline !== 'string' || raw.baseline === '') problems.push('baseline must name a file');
  const paths = raw.paths ?? {};
  for (const [slug, path] of Object.entries(paths)) {
    if (typeof path !== 'string' || !/^[a-z0-9-]+$/.test(path)) problems.push(`paths["${slug}"] must be one path segment`);
  }
  const absent = raw.absent ?? [];
  if (!Array.isArray(absent)) problems.push('absent must be a list of slugs');
  if (problems.length > 0) throw new Error(`${file}: ${problems.join('; ')}`);
  const target: Target = {
    name,
    baseUrl: raw.baseUrl!.replace(/\/+$/, ''),
    baseline: raw.baseline!,
    paths,
    absent,
  };
  cache.set(name, target);
  return target;
}

export function currentTarget(): Target {
  return loadTarget(resolveTargetName());
}

export function resolveBaseUrl(target: Target = currentTarget(), env: NodeJS.ProcessEnv = process.env): string {
  const override = env.BASE_URL?.trim().replace(/\/+$/, '');
  return override || target.baseUrl;
}

export function pagePathSegment(slug: string, target: Target = currentTarget()): string {
  return target.paths[slug] ?? slug;
}

export function presentOn(slug: string, target: Target = currentTarget()): boolean {
  return !target.absent.includes(slug);
}

export function baselinePath(target: Target = currentTarget()): string {
  return join(REPO_ROOT, target.baseline);
}
