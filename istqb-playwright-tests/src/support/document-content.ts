import { inflateRawSync } from 'node:zlib';
import { PDFParse } from 'pdf-parse';

export type DocumentText = { pages: Array<{ num: number; text: string }>; total?: number; error?: string; format?: 'pdf' | 'docx' };
export const MISSING_DECLARATION = {
  syllabusRole: 'content verification needs review: syllabus role is not declared on the inspected cover',
  sampleSet: 'content verification needs review: sample-set declaration is missing',
  compatibleSyllabus: 'content verification needs review: compatible syllabus release is missing',
  pairedSampleSet: 'content verification needs review: paired sample-set declaration is missing',
};

export const releaseVersionMismatch = (row: string, cover: string): string =>
  `row promises version ${row}; document cover declares version ${cover} (syllabus compatibility is a separate version)`;
export async function extractDocumentText(body: Buffer, allPages = false): Promise<DocumentText> {
  const parser = new PDFParse({ data: new Uint8Array(body) });
  try {
    const result = await parser.getText({ first: allPages ? 80 : 4 });
    return { pages: result.pages.map((p) => ({ num: p.num, text: p.text.slice(0, 30_000) })), total: result.total, format: 'pdf' };
  } catch (error) { return { pages: [], error: String(error).split('\n')[0] }; }
  finally { await parser.destroy().catch(() => {}); }
}

const versions = (s: string): string[] => [...s.matchAll(/(?<![A-Za-z])v(?:ersion)?\s*\.?\s*(\d+(?:\.\d+)+[a-z]?)/gi)].map((m) => m[1]!);
const equivalent = (s: string): string => s.toLowerCase().split('.').map((n) => /^\d+$/.test(n) ? String(Number(n)) : n).join('.').replace(/(?:\.0)+$/, '');
const normalized = (s: string): string => s.replace(/[\u2010\u2011\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim();

export function judgeDocumentContent(doc: DocumentText | undefined, label: string, identity?: RegExp, syllabusVersion?: string | string[]): string[] {
  if (!doc) return ['document content was not inspected this run'];
  if (doc.error || !doc.pages.length) return [`document content could not be parsed (${doc.error ?? 'no pages'})`];
  const problems: string[] = [];
  const cover = doc.pages[0]!.text;
  const text = doc.pages.map((p) => p.text).join('\n');
  const shared = /exam[-\s_]structure|rules[-\s_]and[-\s_]recommendations|extension[-\s_]policy/i.test(label);
  if (!shared && identity && !identity.test(normalized(cover))) problems.push('document cover does not identify the promised certification');
  const sample = /sample[-\s_]exam/i.test(label);
  const expectedRole = /answers/i.test(label) ? 'Answers' : sample ? 'Questions' : null;
  const syllabus = /syllabus/i.test(label) && !/overview|release[-\s_]notes|accreditation|new vs old|LO.*new/i.test(label);
  const accreditation = /accreditation/i.test(label);
  if (syllabus) {
    if (/accreditation|sample\s+exam/i.test(cover)) problems.push('document does not identify itself as the promised syllabus');
    else if (!/syllabus/i.test(cover)) problems.push(MISSING_DECLARATION.syllabusRole);
  }
  if (accreditation) {
    const named = /accreditation\s+guidelines/i.test(normalized(cover)) ||
      doc.pages.some((p) => /^Doc\. Name:.*\bAccreditation\b/im.test(p.text));
    if (/sample\s+exam/i.test(cover) || !named && /syllabus/i.test(cover)) problems.push('document does not identify itself as the promised accreditation guidelines');
    else if (!named) problems.push('content verification needs review: accreditation role is not declared in the inspected content');
  }
  if (expectedRole) {
    const combined = normalized(cover + '\n' + (doc.pages[2]?.text ?? ''));
    const explicit = /Sample\s+Exam\s*[-\u2013\u2014]?\s*(Questions|Answers)/i.exec(normalized(cover))?.[1];
    const matches = expectedRole === 'Answers'
      ? /Sample\s+Exam\s*[-\u2013\u2014]?\s*Answers|Answer Sheet/i.test(combined)
      : /Sample\s+Exam\s*[-\u2013\u2014]?\s*Questions/i.test(combined) || !explicit && !/Answer Sheet/i.test(combined) && /Practice Exam/i.test(combined);
    if (!matches || explicit && explicit.toLowerCase() !== expectedRole.toLowerCase()) {
      problems.push(`document does not identify itself as the promised sample exam ${expectedRole.toLowerCase()}`);
    }
  }
  const expectedSet = /sample[-\s_]exam(?:\s+set)?[-\s_]+([A-D])(?=[-\s_]|$)/i.exec(label)?.[1]?.toUpperCase();
  const actualSet = /sample\s+exam\s+set\s+([A-D])\b/i.exec(cover)?.[1]?.toUpperCase();
  if (sample && !actualSet) problems.push(MISSING_DECLARATION.sampleSet);
  if (expectedSet && actualSet && actualSet !== expectedSet) problems.push(`document is sample set ${actualSet}, row promises set ${expectedSet}`);
  if (expectedRole) {
    const compatible = /compatible with syllabus\s*(?:version\s*)?v?\s*(\d+(?:\.\d+)*)/i.exec(normalized(cover))?.[1];
    const family = (v: string): string => v.split('.').slice(0, 2).map(Number).join('.');
    const acceptable = typeof syllabusVersion === 'string' ? [syllabusVersion] : syllabusVersion ?? [];
    if (!compatible) problems.push(MISSING_DECLARATION.compatibleSyllabus);
    if (syllabusVersion && !acceptable.length) problems.push('content verification needs review: page syllabus release is unavailable');
    if (compatible && acceptable.length && !acceptable.some((v) => family(compatible) === family(v))) {
      problems.push(`sample is compatible with syllabus ${compatible}; page offers syllabus ${acceptable.join(' / ')}`);
    }
  }

  const declared = /^\s*(?:Version|v)\s*\.?\s*v?\s*(\d+(?:\.\d+)+[a-z]?)/im.exec(cover)?.[1]
    ?? versions(cover.split('\n').filter((line) => !/compatible with|template/i.test(line)).join('\n'))[0];
  const expected = versions(label).at(-1);
  const year = /(?<!\d)20\d\d(?!\d)/.exec(label)?.[0];
  const yearRelease = /Version\s+(20\d\d)\b/i.exec(cover)?.[1] ?? /^\s*(20\d\d)\s*$/m.exec(cover)?.[1];
  const allowed = typeof syllabusVersion === 'string' ? [syllabusVersion] : syllabusVersion ?? [];
  const verifiedYear = yearRelease && (year === yearRelease || syllabus && allowed.includes(yearRelease));
  if (!declared && !verifiedYear && (expected || syllabus || sample || accreditation)) {
    problems.push('content verification needs review: document release version is missing from the inspected cover');
  }
  if (syllabus && yearRelease && allowed.length && !allowed.includes(yearRelease)) {
    problems.push(`document declares year ${yearRelease}; accepted syllabus releases are ${allowed.join(' / ')}`);
  }
  if (expected && declared && /syllabus|sample[-\s_]exam|accreditation|exam[-\s_]structure/i.test(label) && equivalent(expected) !== equivalent(declared)) {
    problems.push(releaseVersionMismatch(expected, declared));
  }
  if (year && yearRelease && year !== yearRelease) problems.push(`row promises year ${year}; document declares ${yearRelease}`);
  if (/Error!\s*(Reference source not found|Bookmark not defined)/i.test(text)) problems.push('document contains an unresolved reference field');
  if (/\bDra(?:ft|\$)\s+Press\s+Release/i.test(cover)) problems.push('published press release is marked Draft');
  if (/sample exam set\s+notation of exam paper/i.test(cover)) problems.push('document contains a placeholder sample-set name');
  if (expectedRole && /Version\s+Final\b/i.test(cover)) problems.push('sample document has no numeric release version (declares Final)');

  if (/exam[-\s_]structure.*tables/i.test(label)) {
    for (const page of doc.pages) {
      const header = /^\s*(CT[A-Z]*(?:-[A-Za-z0-9]+)+)(?:\s+v[\d.]+[^\n]*)?\s*$/m.exec(page.text)?.[1];
      const heading = /\b(CT[A-Z]*(?:-[A-Za-z0-9]+)+)\s*[-\u2013\u2014]\s*Certified Tester/i.exec(page.text)?.[1];
      if (header && heading && header.toLowerCase() !== heading.toLowerCase()) problems.push(`PDF page ${page.num}: certification header ${header} contradicts section heading ${heading}`);
    }
  }

  if (expectedRole && declared) {
    const setVersion = /sample\s+exam\s+set\s+[A-D]\s+Version\s+(\d+(?:\.\d+)+)/i.exec(normalized(cover))?.[1];
    if (setVersion && equivalent(setVersion) !== equivalent(declared)) problems.push(`sample cover has conflicting document versions ${declared} and ${setVersion}`);
  }
  return [...new Set(problems)];
}

export function extractDocxText(body: Buffer): DocumentText {
  try {
    const end = body.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    if (end < 0 || end + 22 > body.length) throw new Error('missing ZIP directory');
    let pos = body.readUInt32LE(end + 16);
    while (pos + 46 <= body.length && body.readUInt32LE(pos) === 0x02014b50) {
      const method = body.readUInt16LE(pos + 10), packed = body.readUInt32LE(pos + 20), size = body.readUInt32LE(pos + 24);
      const nameLength = body.readUInt16LE(pos + 28), extra = body.readUInt16LE(pos + 30), comment = body.readUInt16LE(pos + 32);
      const name = body.subarray(pos + 46, pos + 46 + nameLength).toString();
      if (name === 'word/document.xml') {
        if (size > 10_000_000) throw new Error('document XML exceeds limit');
        const local = body.readUInt32LE(pos + 42);
        if (body.readUInt32LE(local) !== 0x04034b50) throw new Error('invalid document entry');
        const start = local + 30 + body.readUInt16LE(local + 26) + body.readUInt16LE(local + 28);
        const data = body.subarray(start, start + packed);
        const xml = (method === 0 ? data : method === 8 ? inflateRawSync(data, { maxOutputLength: 10_000_000 }) : Buffer.alloc(0)).toString();
        if (!xml) throw new Error('unsupported document compression');
        const text = xml.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
        return { pages: [{ num: 1, text: text.slice(0, 30_000) }], format: 'docx' };
      }
      pos += 46 + nameLength + extra + comment;
    }
    throw new Error('document XML is missing');
  } catch (error) { return { pages: [], format: 'docx', error: String(error).split('\n')[0] }; }
}

export function judgeSamplePair(doc: DocumentText | undefined, peer: DocumentText | undefined): string[] {
  if (!doc?.pages.length || !peer?.pages.length || doc.error || peer.error) {
    return ['content verification needs review: paired sample content is unavailable'];
  }
  const set = (d: DocumentText): string | undefined => /sample\s+exam\s+set\s+([A-D])\b/i.exec(d.pages[0]!.text)?.[1]?.toUpperCase();
  const roles = [doc, peer].map((d) => {
    const cover = normalized(d.pages[0]!.text), third = normalized(d.pages[2]?.text ?? '');
    return /Sample\s+Exam\s*[-\u2013\u2014]?\s*Answers|Answer Sheet/i.test(cover + third) ? 'answers' :
      /Sample\s+Exam\s*[-\u2013\u2014]?\s*Questions|Practice Exam/i.test(cover + third) ? 'questions' : undefined;
  });
  if (!roles[0] || !roles[1] || roles[0] === roles[1]) return ['paired sample documents do not establish a questions/answers pair'];
  const actual = set(doc), paired = set(peer);
  if (!actual || !paired) return [MISSING_DECLARATION.pairedSampleSet];
  return actual === paired ? [] : [`paired sample documents declare different sets (${actual} and ${paired})`];
}
