const SHARED_DOCUMENT = /exam[-\s_]structure|rules[-\s_]and[-\s_]recommendations|extension[-\s_]policy/i;

const IDENTITY_CHECKED = /syllabus|sample[-\s_]exam|release[-\s_]notes/i;

export const isSharedDocument = (label: string): boolean => SHARED_DOCUMENT.test(label);

export const needsIdentityCheck = (label: string): boolean =>
  !isSharedDocument(label) && IDENTITY_CHECKED.test(label);

export const isSyllabus = (label: string): boolean =>
  !isSharedDocument(label) && /syllabus/i.test(label);

export const labelVersion = (label: string): string | null =>
  /v(\d+(?:\.\d+)+)/i.exec(label)?.[1] ?? null;

export const labelYear = (label: string): string | null =>
  /\b(20\d\d)\b/.exec(label)?.[1] ?? null;

export function judgeSyllabusText(
  text: string,
  textIdentity: RegExp,
  version: string | null,
  year: string | null,
  label: string,
): string[] {
  const problems: string[] = [];
  if (!textIdentity.test(text)) {
    problems.push(`"${label}": syllabus text does not mention the certification (${textIdentity})`);
  }
  if (version) {
    const versionPattern = new RegExp(`v(?:ersion)?\\s*\\.?\\s*${version.replace(/\./g, '\\.')}\\b`, 'i');
    const textSemvers = [...text.matchAll(/v(?:ersion)?\s*\.?\s*(\d+(?:\.\d+)+)/gi)].map((m) => m[1]);
    const textYearVersion = /v(?:ersion)?\s*(20\d\d)\b/i.exec(text)?.[1];
    if (!versionPattern.test(text) && !(year && text.includes(year))) {
      if (textYearVersion) {
        if (year && textYearVersion !== year) {
          problems.push(
            `"${label}": syllabus text carries Version ${textYearVersion} instead of ${version} ${year}`,
          );
        }
      } else if (textSemvers.length > 0) {
        problems.push(
          `"${label}": syllabus text carries version ${[...new Set(textSemvers)].join('/')} instead of ${version}`,
        );
      }
    }
  }
  return problems;
}
