import type { QuestionData } from './types.ts';
import {
  DEMO_QUESTION_BANK,
  getDemoMultiSpecialtyQuestions,
  getDemoQuestions,
} from './data/demoQuestionBank.ts';

/**
 * Public demo bank.
 * This file keeps the private-trainer export names so the existing
 * server and client compile, but it only contains the fictional
 * demo cases from data/demoQuestionBank.ts.
 */
export const SPECIALTY_MIR_BANK: Record<string, QuestionData[]> =
  DEMO_QUESTION_BANK;

export function getCuratedMirQuestions(
  specialty: string,
  quantity: number
): QuestionData[] {
  return getDemoQuestions(specialty, quantity);
}

export function getCuratedMultiSpecialtyMirQuestions(
  specialties: string[],
  quantity: number
): QuestionData[] {
  return getDemoMultiSpecialtyQuestions(specialties, quantity);
}
