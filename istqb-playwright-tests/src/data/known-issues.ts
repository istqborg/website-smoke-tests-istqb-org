import { test } from '@playwright/test';
import { currentTarget, type TargetName } from '../env/targets';

/**
 * Known problems on the site, each tracked in a GitHub issue.
 *
 * A test listed here is marked as expected to fail (test.fail), so the run
 * stays green while the problem is open and only new problems turn it red.
 * When the site is fixed, the test reports "expected to fail, but passed":
 * remove its entry then (and close the issue).
 */
export interface KnownIssue {
  /** GitHub issue URL. */
  issue: string;
  /** Page slug (as in src/data/certifications.ts) or 'shared-documents'. */
  page: string;
  /** Exact test title. */
  test: string;
  /** Targets where the problem exists; all targets when omitted. */
  targets?: TargetName[];
}

const ISSUES = 'https://github.com/istqborg/website-smoke-tests-istqb-org/issues';
const ACCREDITATION = 'page offers Accreditation Guidelines';
const titleLink = (key: string): string => `«${key}» title link serves the promised document`;

const MISSING_ACCREDITATION = [
  'certified-tester-acceptance-testing-ct-act',
  'certified-tester-automotive-software-tester-ct-aut',
  'certified-tester-expert-level-assessing-test-processes-ctel-itp-atp',
  'certified-tester-expert-level-implementing-test-process-improvement-ctel-itp-itpi',
  'certified-tester-expert-level-test-management-managing-the-test-team-ctel-tm-mtt',
  'certified-tester-expert-level-test-management-operational-test-management-ctel-tm-otm',
  'certified-tester-expert-level-test-management-strategic-test-management-ctel-tm-sm',
  'certified-tester-foundation-level-agile-tester-ctfl-at',
  'certified-tester-mobile-application-testing-ct-mat',
  'certified-tester-model-based-tester-ct-mbt',
  'certified-tester-performance-testing-ct-pt',
  'certified-tester-security-test-engineer',
  'certified-tester-security-tester-ct-sec',
  'certified-tester-advanced-level-test-analyst-retiring',
];

export const KNOWN_ISSUES: KnownIssue[] = [
  ...MISSING_ACCREDITATION.map((page) => ({ issue: `${ISSUES}/11`, page, test: ACCREDITATION })),
  {
    issue: `${ISSUES}/12`,
    page: 'certified-tester-automotive-software-tester-ct-aut',
    test: titleLink('ISTQB CT-AuT Sample Exam A- Answers'),
  },
  {
    issue: `${ISSUES}/13`,
    page: 'certified-tester-digital-accessibility-testing',
    test: titleLink('CT-DAT Sample Exam Answers'),
  },
  {
    issue: `${ISSUES}/13`,
    page: 'certified-tester-security-test-analyst',
    test: titleLink('CT-STA Sample Exam Answers'),
  },
  {
    issue: `${ISSUES}/14`,
    page: 'certified-tester-digital-accessibility-testing',
    test: titleLink('ISTQB CT-DAT Press Release & FAQs'),
  },
  {
    issue: `${ISSUES}/15`,
    page: 'certified-tester-security-test-engineer',
    test: titleLink('ISTQB CT-STE Sample Exam Questions'),
  },
  {
    issue: `${ISSUES}/15`,
    page: 'certified-tester-security-test-engineer',
    test: titleLink('ISTQB CT-STE Sample Exam Answers'),
  },
  {
    issue: `${ISSUES}/16`,
    page: 'shared-documents',
    test: '«ISTQB Exam Structures & Rules Tables» content is correct',
  },
];

export function knownIssueFor(page: string, title: string): KnownIssue | undefined {
  const target = currentTarget().name;
  return KNOWN_ISSUES.find((k) => k.page === page && k.test === title && (!k.targets || k.targets.includes(target)));
}

/** Call at the start of a test body: marks the test as a known failure when it is listed. */
export function markKnownIssue(page: string, title: string): void {
  const known = knownIssueFor(page, title);
  if (!known) return;
  test.info().annotations.push({ type: 'issue', description: known.issue });
  test.fail(true, `known site issue: ${known.issue}`);
}
