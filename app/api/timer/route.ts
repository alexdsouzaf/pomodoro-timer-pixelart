import { NextResponse } from "next/server";

const DEFAULT_SETTINGS = {
  workMinutes: 25,
  breakMinutes: 5,
};

export async function GET() {
  return NextResponse.json(DEFAULT_SETTINGS);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const { breakMinutes: rawBreak, workMinutes: rawWork } = body as Record<string, unknown>;
  const parsedBreak = Number(rawBreak);
  const parsedWork = Number(rawWork);
  if (!Number.isFinite(parsedBreak) && rawBreak !== undefined) {
    return NextResponse.json({ error: "breakMinutes must be a number" }, { status: 400 });
  }
  if (!Number.isFinite(parsedWork) && rawWork !== undefined) {
    return NextResponse.json({ error: "workMinutes must be a number" }, { status: 400 });
  }
  const breakMinutes = Number.isFinite(parsedBreak)
    ? Math.max(1, Math.min(60, parsedBreak))
    : DEFAULT_SETTINGS.breakMinutes;
  const workMinutes = Number.isFinite(parsedWork)
    ? Math.max(1, Math.min(120, parsedWork))
    : DEFAULT_SETTINGS.workMinutes;
  return NextResponse.json({ workMinutes, breakMinutes });
}
