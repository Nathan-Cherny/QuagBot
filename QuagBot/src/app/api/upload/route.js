import { NextResponse } from "next/server";
import { authenticatedRoute } from "@/lib/ai-route";
import {
  AIError,
  MAX_MESSAGE_LENGTH,
  sendAIMessage,
  streamAIMessage,
} from "@/lib/ai-backend.mjs";

export const POST = authenticatedRoute(async (request, body, userId) => {
  const DEVELOPER_KEY = process.env.DEVELOPER_KEY;
  if (!DEVELOPER_KEY) {
    throw AIError("No developer key configured");
  }

  const file = body.file;

  const options = {
    userId,
    signal: request.signal,
    developerKey: DEVELOPER_KEY,
    file: file,
  };

  console.log(JSON.stringify(options));

  return NextResponse.json({ test: 1 });

  //   const payload = await sendAIMessage(options);
  //   return NextResponse.json(payload);
});
