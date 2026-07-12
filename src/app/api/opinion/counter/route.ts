import { generateOpinionCounter } from "@/lib/openai/opinion";
import { handleOpinionRequest } from "@/lib/openai/opinion-route-handler";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handleOpinionRequest(request, generateOpinionCounter, "opinion/counter");
}
