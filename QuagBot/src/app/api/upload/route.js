import { NextResponse } from "next/server";
import { authenticatedRoute } from "@/lib/ai-route";
import {
  AIError,
  MAX_UPLOAD_BYTES,
  UPLOAD_FIELD,
  uploadAIDocument,
} from "@/lib/ai-backend.mjs";

function isPDF(file) {
  return (
    file.type === "application/pdf" || file.name?.toLowerCase().endsWith(".pdf")
  );
}

// Browser -> this route (multipart, session-authenticated) -> AI backend
// POST /uploadedu (multipart "files" list, X-User-ID from the verified session).
export const POST = authenticatedRoute(async (request, _body) => {
  let form;
  try {
    form = await request.formData();
  } catch {
    throw new AIError("Send the PDF as multipart form data.", 400);
  }

  const files = form
    .getAll(UPLOAD_FIELD)
    .filter((f) => f && typeof f !== "string" && typeof f.arrayBuffer === "function");
  if (files.length === 0) throw new AIError("Choose a PDF to upload.", 400);
  if (files.some((f) => !isPDF(f))) throw new AIError("Please choose PDF files only.", 400);
  if (files.some((f) => f.size === 0)) throw new AIError("That file is empty.", 400);
  if (files.reduce((sum, f) => sum + f.size, 0) > MAX_UPLOAD_BYTES) {
    throw new AIError("That upload is too large. Keep it under 25 MB.", 413);
  }

  const payload = await uploadAIDocument({
    files,
    signal: request.signal,
  });
  return NextResponse.json(payload);
});
