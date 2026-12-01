import { NextResponse } from "next/server";
import { getInitials, readBoard, writeBoard } from "@/lib/store";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    name?: string;
    role?: string;
    isManager?: boolean;
  };

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  const board = await readBoard();
  const role =
    typeof body.role === "string" && body.role.trim()
      ? body.role.trim()
      : "Teammate";
  const isManager = Boolean(body.isManager);

  const existing = board.people.find(
    (p) => p.name.toLowerCase() === name.toLowerCase()
  );

  if (existing) {
    existing.role = role;
    existing.isManager = isManager;
  } else {
    board.people.push({
      id: `person-${Date.now()}`,
      name,
      role,
      isManager,
      initials: getInitials(name),
    });
  }

  await writeBoard(board);
  return NextResponse.json(board);
}
