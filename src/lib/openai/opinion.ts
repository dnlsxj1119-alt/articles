import {
  OPINION_COUNTER_SYSTEM_PROMPT,
  OPINION_EXPAND_SYSTEM_PROMPT,
  OPINION_REFINE_SYSTEM_PROMPT,
  buildCounterInput,
  buildExpandInput,
  buildRefineInput,
} from "./opinion-prompt";
import {
  opinionCounterSchema,
  opinionExpandSchema,
  opinionRefineSchema,
  type OpinionCounterResult,
  type OpinionExpandResult,
  type OpinionRefineResult,
} from "./opinion-schema";
import { requestStructuredJson } from "./request-json";

export interface OpinionActionInput {
  articleContent: string;
  opinion: string;
}

export function refineOpinion(input: OpinionActionInput): Promise<OpinionRefineResult> {
  return requestStructuredJson(
    OPINION_REFINE_SYSTEM_PROMPT,
    buildRefineInput(input.articleContent, input.opinion),
    opinionRefineSchema,
  );
}

export function expandOpinion(input: OpinionActionInput): Promise<OpinionExpandResult> {
  return requestStructuredJson(
    OPINION_EXPAND_SYSTEM_PROMPT,
    buildExpandInput(input.articleContent, input.opinion),
    opinionExpandSchema,
  );
}

export function generateOpinionCounter(input: OpinionActionInput): Promise<OpinionCounterResult> {
  return requestStructuredJson(
    OPINION_COUNTER_SYSTEM_PROMPT,
    buildCounterInput(input.articleContent, input.opinion),
    opinionCounterSchema,
  );
}
