import { NextResponse } from "next/server";
import { isDeveloperAuthenticated } from "@/lib/auth";
import { readBoard, writeBoard } from "@/lib/store";
import type { FocusState } from "@/lib/types";

const VALID_FOCUS_STATES: FocusState[] = [
  "deep_work",
  "in_review",
  "blocked",
  "available",
];

export async function PUT(request: Request) {
  if (!(await isDeveloperAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as {
    title?: string;
    details?: string;
    status?: FocusState;
    activeTaskId?: string | null;
  };

  const board = await readBoard();
  const nextTitle =
    typeof body.title === "string" ? body.title.trim() : board.currentFocus.title;
  if (!nextTitle) {
    return NextResponse.json(
      { error: "Current focus title cannot be empty" },
      { status: 400 }
    );
  }

  const nextStatus =
    body.status && VALID_FOCUS_STATES.includes(body.status)
      ? body.status
      : board.currentFocus.status;

  board.currentFocus = {
    title: nextTitle,
    details:
      typeof body.details === "string"
        ? body.details.trim()
        : board.currentFocus.details,
    status: nextStatus,
    activeTaskId:
      body.activeTaskId !== undefined
        ? body.activeTaskId
        : board.currentFocus.activeTaskId,
    updatedAt: new Date().toISOString(),
  };

  await writeBoard(board);
  return NextResponse.json(board);
}
