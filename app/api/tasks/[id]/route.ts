import { NextResponse } from "next/server";
import { isDeveloperAuthenticated } from "@/lib/auth";
import {
  getLocalDateKey,
  isValidPriority,
  isValidStatus,
  readBoard,
  writeBoard,
} from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isDeveloperAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await request.json()) as {
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    devNote?: string;
    tags?: string[];
    setAsCurrentFocus?: boolean;
  };

  const board = await readBoard();
  const idx = board.tasks.findIndex((t) => t.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const task = board.tasks[idx];
  const now = new Date().toISOString();

  if (typeof body.title === "string" && body.title.trim()) {
    task.title = body.title.trim();
  }
  if (typeof body.description === "string") {
    task.description = body.description.trim();
  }
  if (isValidStatus(body.status)) {
    task.status = body.status;
    if (body.status === "done") {
      task.taskDate = getLocalDateKey();
    }
  }
  if (isValidPriority(body.priority)) {
    task.priority = body.priority;
  }
  if (typeof body.devNote === "string") {
    task.devNote = body.devNote.trim();
  }
  if (Array.isArray(body.tags)) {
    task.tags = body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 5);
  }
  task.updatedAt = now;

  if (body.setAsCurrentFocus) {
    task.status = "in_progress";
    board.currentFocus = {
      title: task.title,
      details:
        task.devNote ||
        task.description ||
        `Assigned by ${task.assignedByName} (${task.assignedByRole})`,
      status: "deep_work",
      activeTaskId: task.id,
      updatedAt: now,
    };
  }

  board.tasks[idx] = task;
  await writeBoard(board);
  return NextResponse.json({ task, board });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isDeveloperAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const board = await readBoard();
  const before = board.tasks.length;
  board.tasks = board.tasks.filter((t) => t.id !== id);
  if (board.tasks.length === before) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  if (board.currentFocus.activeTaskId === id) {
    board.currentFocus.activeTaskId = null;
  }

  await writeBoard(board);
  return NextResponse.json({ board });
}
