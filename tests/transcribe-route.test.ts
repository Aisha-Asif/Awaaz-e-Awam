import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/ai", () => ({
  transcribeAudio: vi.fn(async () => "Mera naam Ali Raza hai."),
}));

import { POST } from "@/app/api/transcribe/route";
import { transcribeAudio } from "@/lib/ai";

const call = (audio: File) => {
  const fd = new FormData();
  fd.append("audio", audio);
  return POST(new NextRequest("http://localhost/api/transcribe", { method: "POST", body: fd }));
};

beforeEach(() => vi.mocked(transcribeAudio).mockClear());

describe("POST /api/transcribe", () => {
  it("rejects oversized audio before transcribing", async () => {
    const res = await call(new File([new Uint8Array(8 * 1024 * 1024 + 1)], "big.webm", { type: "audio/webm" }));
    expect(res.status).toBe(413);
    expect(transcribeAudio).not.toHaveBeenCalled();
  });

  it("rejects an empty audio file", async () => {
    const res = await call(new File([], "empty.webm", { type: "audio/webm" }));
    expect(res.status).toBe(400);
    expect(transcribeAudio).not.toHaveBeenCalled();
  });
});
