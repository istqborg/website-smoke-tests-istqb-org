import { createHash } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';

export interface DownloadCheck {
  ok: boolean;

  problems: string[];

  filename: string;

  sha256: string;

  bytes: number;

  body: Buffer;

  delivery: 'download' | 'tab';
}

const MIN_BYTES = 4_096;

export const isPdf = (filename: string): boolean => filename.toLowerCase().endsWith('.pdf');

const MAGIC: Record<string, (body: Buffer) => boolean> = {

  pdf: (body) => body.subarray(0, 16).toString('latin1').trimStart().startsWith('%PDF'),
  docx: (body) => body.subarray(0, 2).toString('latin1') === 'PK',
  zip: (body) => body.subarray(0, 2).toString('latin1') === 'PK',
};

export async function fetchDownload(
  request: APIRequestContext,
  url: string,
): Promise<DownloadCheck> {
  let status: number;
  let body: Buffer;
  let filename = '';
  let delivery: 'download' | 'tab' = 'download';
  try {
    const response = await request.get(url, { timeout: 45_000 });
    status = response.status();
    body = await response.body();
    const disposition = response.headers()['content-disposition'] ?? '';
    const contentType = response.headers()['content-type'] ?? '';
    const fromHeader = /filename="?([^";]+)/.exec(disposition)?.[1];
    filename = fromHeader ?? decodeURIComponent(new URL(response.url()).pathname.split('/').pop() ?? '');
    if (!/^\s*attachment/i.test(disposition) && /application\/pdf/i.test(contentType)) {
      delivery = 'tab';
    }
  } catch (error) {
    return {
      ok: false,
      problems: [`request failed (${(error as Error).message.split('\n')[0]})`],
      filename,
      sha256: '',
      bytes: 0,
      body: Buffer.alloc(0),
      delivery,
    };
  }

  const problems: string[] = [];
  if (status !== 200) problems.push(`HTTP ${status}`);
  if (status === 200 && body.length < MIN_BYTES) {
    problems.push(`body too small (${body.length} bytes)`);
  }
  if (status === 200) {
    const extension = filename.split('.').pop()?.toLowerCase() ?? '';
    const magicCheck = MAGIC[extension];
    if (!magicCheck) {
      problems.push(`unexpected document type ".${extension}" (${filename})`);
    } else if (!magicCheck(body)) {
      problems.push(`content is not a valid .${extension} (${filename})`);
    }
  }
  return {
    ok: problems.length === 0,
    problems,
    filename,
    sha256: createHash('sha256').update(body).digest('hex'),
    bytes: body.length,
    body,
    delivery,
  };
}
