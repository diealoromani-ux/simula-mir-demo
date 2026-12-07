import type {
  ClinicalMnemonicResponse,
  ClinicalTutorResponse,
  DiffDiagResponse,
  OptionDiscardAnalysis,
} from '../types';

const DEMO_TAG = 'Demo mode: fixed sample. No model was called.';

export function demoOptionDiscard(optionKey: string): OptionDiscardAnalysis {
  return {
    optionKey: optionKey || 'X',
    discardReason: `${DEMO_TAG} Option ${optionKey} does not match the severity or the time window in this fictional case.`,
    whenWouldItBeCorrect:
      'It could be the right step in a more stable patient, or later in the same illness, once the emergency step is done.',
    clinicalTrap: 'A nearby step in the algorithm, offered one beat too early or too late.',
    keyPivot: 'Check blood pressure, airway, and how many minutes or hours have passed.',
  };
}

export function demoTutor(explanation: string): ClinicalTutorResponse {
  return {
    tutorSummary: `${DEMO_TAG} The case is testing whether you name the syndrome and pick the matching next step.`,
    coreRationale:
      explanation ||
      'Use the pivot finding in the vignette. The correct option is the step that fits that finding, not a later or earlier one.',
    keyCheckpoints: [
      'Read the lead-in before the story.',
      'Mark the vital signs and the clock time.',
      'Reject options that skip straight to a procedure the vignette has not earned.',
    ],
    clinicalRecommendation:
      'Write the pivot finding and the correct next step on a card. This demo does not store a live tutor transcript on a server.',
  };
}

export function demoMnemonic(): ClinicalMnemonicResponse {
  return {
    rule: 'DEMO — PIVOT, CLOCK, STEP',
    mnemonicBreakdown: [
      'P — Pivot finding in the vignette',
      'C — Clock time or severity',
      'S — Step that matches both',
    ],
    explanation: `${DEMO_TAG} Tie the one abnormal finding to the single next action. Ignore the biographical detail.`,
    retentionHook:
      'If you can say the pivot out loud, the right option is the one that acts on it now.',
  };
}

export function demoDifferential(optionA: string, optionB: string): DiffDiagResponse {
  return {
    differentiatingFeature: `${DEMO_TAG} Urgency versus a later, elective step.`,
    comparisonPoints: [
      {
        criterion: 'When it fits',
        optionA: optionA.slice(0, 80),
        optionB: optionB.slice(0, 80),
      },
      {
        criterion: 'What the vignette must show',
        optionA: 'The finding that makes this option the immediate step.',
        optionB: 'A calmer course, or a step that comes only after the first one.',
      },
    ],
    verdictInThisCase:
      'In this fictional case the vital signs and the clock pick one option. The other remains a real treatment for a different moment.',
  };
}
