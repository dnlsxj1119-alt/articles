export type {
  OpinionCounterResult,
  OpinionExpandResult,
  OpinionRefineResult,
} from "@/lib/openai/opinion-schema";

export interface OpinionActionRequest {
  articleContent: string;
  opinion: string;
}
