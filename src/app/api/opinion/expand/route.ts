import { expandOpinion } from "@/lib/openai/opinion";
import { handleOpinionRequest } from "@/lib/openai/opinion-route-handler";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  return handleOpinionRequest(request, expandOpinion, "opinion/expand");
}
