export const SYLLABUS_RELEASE_ALIASES: Record<string, { semantic: string; year: string }> = {
  'certified-tester-acceptance-testing-ct-act': { semantic: '1.0', year: '2019' },
  'certified-tester-acceptance-testing': { semantic: '1.0', year: '2019' },
  'certified-tester-expert-level-assessing-test-processes-ctel-itp-atp': { semantic: '1.0', year: '2011' },
  'certified-tester-expert-level-implementing-test-process-improvement-ctel-itp-itpi': { semantic: '1.0', year: '2011' },
  'certified-tester-expert-level-test-management-managing-the-test-team-ctel-tm-mtt': { semantic: '1.0', year: '2011' },
  'certified-tester-expert-level-test-management-operational-test-management-ctel-tm-otm': { semantic: '1.0', year: '2011' },
  'certified-tester-expert-level-test-management-strategic-test-management-ctel-tm-sm': { semantic: '1.0', year: '2011' },
  'certified-tester-foundation-level-agile-tester-ctfl-at': { semantic: '1.0', year: '2014' },
  'certified-tester-gambling-industry-tester-ct-gt': { semantic: '1.0', year: '2019' },
  'certified-tester-mobile-application-testing-ct-mat': { semantic: '1.0', year: '2019' },
  'certified-tester-performance-testing-ct-pt': { semantic: '1.0', year: '2018' },
  'certified-tester-security-tester-ct-sec': { semantic: '1.0', year: '2016' },
  'certified-tester-usability-testing-ct-ut-v1-retiring': { semantic: '1.0', year: '2018' },
};

export function syllabusReleaseVersions(slug: string, pinnedVersion?: string | null, pinnedYear?: string | null): string[] {
  const alias = SYLLABUS_RELEASE_ALIASES[slug];
  return [...new Set([pinnedVersion, pinnedYear,
    ...(alias && alias.semantic === pinnedVersion && (!pinnedYear || pinnedYear === alias.year) ? [alias.year] : []),
  ].filter((v): v is string => !!v))];
}

export const REVIEWED_SAMPLE_PAIRS = [
  {
    pages: ['certified-tester-advanced-level-test-analyst'],
    answers: '1236b7469f2faf0a6d1527c6553270a43aeb3af95c2766fe02870d6be6f3cd1c',
    questions: 'e706ddde9292982210d61d6b401468a48685ca77165dbe530205ee4d6d53e178',
  },
  {
    pages: [
      'certified-tester-expert-level-test-management-managing-the-test-team-ctel-tm-mtt',
      'certified-tester-expert-level-test-management-operational-test-management-ctel-tm-otm',
      'certified-tester-expert-level-test-management-strategic-test-management-ctel-tm-sm',
    ],
    answers: 'aad9c043d9e8eeffbf40aae8f690373a97d5d916a06d1b1f46532887769663c3',
    questions: '4c68a3736b831e4900c3a259245fbf2065d5c5d18ad2f9984f04e8a0eeb3bca9',
    syllabusVersion: '1.0',
  },
  {
    pages: ['certified-tester-quality-in-devops-ct-qdo'],
    answers: 'b3e26535157790be6db5d025831443e926cb8c8e59ffada49c0d4291b1ee87e4',
    questions: '8df9b7aff266d56c870cb73d326e78d51326a6f2e705159d054140f628bcd5d6',
  },

  {
    pages: ['certified-tester-advanced-level-agile-tester-ctal-at'],
    answers: 'e35e21a6c85e2d65fe2c58f775df8674411488b531bc3183b82408ab6da1a599',
    questions: '50afed0ea566f16a0e9a6c4acc578f1aac2a8c3b7f7970891ef97629e315097e',
    syllabusVersion: '2.0',
  },
];

export const REVIEWED_SYLLABUS_COVERS: Readonly<Record<string, string>> = {
  'certified-tester-expert-level-test-management': '0ec0638471ed2320cc6639b37c04b78dc35c7c8b17f8c2b7be34a0fa8ac02cae',
};

export const REVIEWED_RELEASE_LABELS: ReadonlyArray<{ page: string; sha256: string; rowVersion: string; coverVersion: string }> = [
  {
    page: 'certified-tester-advanced-level-test-management-ctal-tm-v3-0',
    sha256: 'bce94229b38061ca5da33969d17f80919f6dedc4da0614c0862a0ff9692179f2',
    rowVersion: '3.0',
    coverVersion: '1.0',
  },
  {
    page: 'certified-tester-foundation-level-ctfl-v4-0',
    sha256: 'af7eda71b029e446319c7b32329ab41f2b759f128fd2947971411b69c41f4694',
    rowVersion: '4.0',
    coverVersion: '0.3',
  },
  {
    page: 'certified-tester-expert-level-test-management',
    sha256: '632669f9d2dfd0284d39bd90c9cbbce8ce2e9c147fd6ed2d9d7d0f2a353c3ccf',
    rowVersion: '2.0',
    coverVersion: '1.0',
  },
  {
    page: 'certified-tester-expert-level-test-management',
    sha256: '165ffbf4ea627aa14ba84225067a387052ef8e57ffdae5ed4f03e150d13e5c3a',
    rowVersion: '2.0',
    coverVersion: '1.0',
  },
];
