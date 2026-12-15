import { pagePathSegment, presentOn } from '../env/targets.ts';

export interface Certification {

  slug: string;

  name: string;

  legacy?: boolean;

  identity: RegExp;

  textIdentity: RegExp;
}

export const CERTIFICATIONS: Certification[] = [
  { slug: 'certified-tester-acceptance-testing-ct-act', name: 'CT-AcT Acceptance Testing', identity: /CT-?AcT|acceptance/i, textIdentity: /Acceptance Testing/i },
  { slug: 'certified-tester-advanced-level-agile-technical-tester-ctal-att', name: 'CTAL-ATT Agile Technical Tester', identity: /CTAL-?ATT/i, textIdentity: /Agile Technical Tester/i },
  { slug: 'certified-tester-advanced-level-agile-tester-ctal-at', name: 'CTAL-AT Agile Tester', identity: /CTAL-?AT/i, textIdentity: /Agile Tester/i },
  { slug: 'certified-tester-advanced-level-technical-test-analyst-ctal-tta', name: 'CTAL-TTA Technical Test Analyst', identity: /CTAL-?TTA|ATTA/i, textIdentity: /Technical Test Analyst/i },
  { slug: 'certified-tester-advanced-level-test-analyst', name: 'CTAL-TA Test Analyst', identity: /CTAL-?TA/i, textIdentity: /Test Analyst/i },
  { slug: 'certified-tester-advanced-level-test-analyst-retiring', name: 'CTAL-TA Test Analyst (retiring)', identity: /CTAL-?TA/i, textIdentity: /Test Analyst/i },
  { slug: 'certified-tester-advanced-level-test-automation-engineering-ctal-tae-v2-0', name: 'CTAL-TAE v2.0 Test Automation Engineering', identity: /CTAL-?TAE|-TAE/i, textIdentity: /Test Automation Engineer/i },
  { slug: 'certified-tester-advanced-level-test-management-ctal-tm-v3-0', name: 'CTAL-TM v3.0 Test Management', identity: /CTAL-?TM/i, textIdentity: /Test Management/i },
  { slug: 'certified-tester-agile-test-leadership-at-scale-ct-atlas', name: 'CT-ATLaS Agile Test Leadership at Scale', identity: /ATLaS/i, textIdentity: /Agile Test Leadership/i },
  { slug: 'certified-tester-ai-testing-ct-ai-retiring', name: 'CT-AI AI Testing (retiring)', identity: /CT-?AI|CTAI/i, textIdentity: /AI[-\s]?Testing|Artificial Intelligence/i },
  { slug: 'certified-tester-ai-testing-ct-ai', name: 'CT-AI AI Testing', identity: /CT-?AI|CTAI/i, textIdentity: /AI[-\s]?Testing|Artificial Intelligence/i },
  { slug: 'certified-tester-automotive-software-tester-ct-aut', name: 'CT-AuT Automotive Software Tester', identity: /CT-?AuT/i, textIdentity: /Automotive/i },
  { slug: 'certified-tester-expert-level-assessing-test-processes-ctel-itp-atp', name: 'CTEL-ITP ATP Assessing Test Processes', identity: /CTEL-?ITP|-ITP/i, textIdentity: /Test(?:ing)? Process/i },
  { slug: 'certified-tester-expert-level-implementing-test-process-improvement-ctel-itp-itpi', name: 'CTEL-ITP ITPI Implementing Test Process Improvement', identity: /CTEL-?ITP|-ITP/i, textIdentity: /Test(?:ing)? Process/i },
  { slug: 'certified-tester-expert-level-test-management-managing-the-test-team-ctel-tm-mtt', name: 'CTEL-TM MTT Managing the Test Team', identity: /CTEL-?TM/i, textIdentity: /Test Management/i },
  { slug: 'certified-tester-expert-level-test-management-operational-test-management-ctel-tm-otm', name: 'CTEL-TM OTM Operational Test Management', identity: /CTEL-?TM/i, textIdentity: /Test Management/i },
  { slug: 'certified-tester-expert-level-test-management-strategic-test-management-ctel-tm-sm', name: 'CTEL-TM SM Strategic Test Management', identity: /CTEL-?TM/i, textIdentity: /Test Management/i },
  { slug: 'certified-tester-finance-testing-ct-ft', name: 'CT-FT Finance Testing', identity: /CT-?FT/i, textIdentity: /Financ/i },
  { slug: 'certified-tester-foundation-level-agile-tester-ctfl-at', name: 'CTFL-AT Foundation Level Agile Tester', identity: /CTFL-?AT/i, textIdentity: /Agile Tester/i },
  { slug: 'certified-tester-foundation-level-ctfl-v4-0', name: 'CTFL v4.0 Foundation Level', identity: /CTFL/i, textIdentity: /Foundation Level/i },
  { slug: 'certified-tester-gambling-industry-tester-ct-gt', name: 'CT-GT Gambling Industry Tester', identity: /CT-?GT|gambling/i, textIdentity: /Gambling/i },
  { slug: 'certified-tester-game-testing-ct-game', name: 'CT-GaMe Game Testing', identity: /GaMe/i, textIdentity: /Game/i },
  { slug: 'certified-tester-mobile-application-testing-ct-mat', name: 'CT-MAT Mobile Application Testing', identity: /CT-?MAT/i, textIdentity: /Mobile Application/i },
  { slug: 'certified-tester-model-based-tester-ct-mbt', name: 'CT-MBT Model-Based Tester', identity: /CT-?MBT|-MBT/i, textIdentity: /Model[-\s]?Based/i },
  { slug: 'certified-tester-performance-testing-ct-pt', name: 'CT-PT Performance Testing', identity: /CT-?PT/i, textIdentity: /Performance Testing/i },
  { slug: 'certified-tester-quality-in-devops-ct-qdo', name: 'CT-QDO Quality in DevOps', identity: /CT-?QDO|-QDO/i, textIdentity: /DevOps/i },
  { slug: 'certified-tester-security-test-engineer', name: 'CT-STE Security Test Engineer', identity: /-STE|_STE/i, textIdentity: /Security Test Engineer/i },
  { slug: 'certified-tester-security-tester-ct-sec', name: 'CT-SEC Security Tester', identity: /CT-?SEC/i, textIdentity: /Security Test(?:er|ing)/i },
  { slug: 'certified-tester-test-automation-strategy-ct-tas', name: 'CT-TAS Test Automation Strategy', identity: /CT-?TAS|-TAS/i, textIdentity: /Test Automation Strategy/i },
  { slug: 'certified-tester-usability-testing-ct-ut', name: 'CT-UT Usability Testing', identity: /CT-?UT|usability/i, textIdentity: /Usability/i },
  { slug: 'gen-ai', name: 'CT-GenAI Testing with Generative AI', identity: /Gen-?AI/i, textIdentity: /Generative AI|GenAI/i },
  { slug: 'certified-tester-digital-accessibility-testing', name: 'CT-DAT Digital Accessibility Testing', identity: /CT-?DAT/i, textIdentity: /Digital Accessibility Testing/i },
  { slug: 'certified-tester-expert-level-test-management', name: 'CTEL-TM Expert Level Test Management', identity: /CTEL-?TM/i, textIdentity: /Test Management/i },
  { slug: 'certified-tester-security-test-analyst', name: 'CT-STA Security Test Analyst', identity: /CT[-_]?STA/i, textIdentity: /Security Test Analyst/i },

  { slug: 'certified-tester-game-testing-ct-game-retiring', name: 'CT-GaMe Game Testing (retiring)', legacy: true, identity: /GaMe/i, textIdentity: /Game/i },
  { slug: 'certified-tester-usability-testing-ct-ut-v1-retiring', name: 'CT-UT Usability Testing (retiring)', legacy: true, identity: /CT-?UT|usability/i, textIdentity: /Usability/i },

  { slug: 'certified-tester-acceptance-testing', name: 'CT-AcT Acceptance Testing (legacy URL)', legacy: true, identity: /CT-?AcT|acceptance/i, textIdentity: /Acceptance Testing/i },
];

export const certificationPath = (c: Certification): string => `/certifications/${pagePathSegment(c.slug)}/`;

export const certificationsOnTarget = (): Certification[] => CERTIFICATIONS.filter((c) => presentOn(c.slug));
