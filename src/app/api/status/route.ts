// GET /api/status — lets the client know whether the server is in demo mode.
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const demo =
    process.env.DEMO_MODE === "true" ||
    !process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  return NextResponse.json({ demo });
}
