'use client';

import {
  EMPTY_AUTOMATION,
  allIds,
  allSteps,
  blockFor,
  conditionText,
  insertStep,
  isUnset,
  moveStep,
  removeStep,
  replaceStep,
  valueText,
} from './ai-flow.automation.js';
import { AiAutomationParamField } from './ai-flow.js';
import { BranchGlyph } from './ai-flow.glyphs.js';

/**
 * What an editor of an `AiAutomation` is made of. AiAutomationSentence uses it to
 * read and change the same value as AiFlow; an app can use it for a view of its own.
 */
export const aiAutomationModel = {
  /** An automation with nothing in it. */
  empty: EMPTY_AUTOMATION,
  /** Every step, with the ones inside conditions. */
  allSteps,
  /** Every id in use, for making a new one. */
  allIds,
  /** The catalog entry of a trigger or action. */
  blockFor,
  isUnset,
  valueText,
  conditionText,
  insertStep,
  moveStep,
  removeStep,
  replaceStep,
  /** The field for one part of a trigger or action. */
  ParamField: AiAutomationParamField,
  ConditionIcon: BranchGlyph,
} as const;
