import { refineOpinion } from "@/lib/openai/opinion";
import { handleOpinionRequest } from "@/lib/openai/opinion-route-handler";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handleOpinionRequest(request, refineOpinion, "opinion/refine");
}
