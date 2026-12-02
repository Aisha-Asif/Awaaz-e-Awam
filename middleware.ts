import { NextRequest, NextResponse } from "next/server";
import { allowRequest } from "@/lib/rate-limit";

export function middleware(req: NextRequest) {
  const ip =
    req.ip ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "unknown";
  if (!allowRequest(ip)) {
    return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/transcribe", "/api/process-speech", "/api/process-answer", "/api/scan-form"],
};
