import { NextResponse } from "next/server";
import { isDeveloperAuthenticated } from "@/lib/auth";
import { readBoard, writeBoard } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const board = await readBoard();
  return NextResponse.json(board);
}

export async function PATCH(request: Request) {
  if (!(await isDeveloperAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as {
    developerName?: string;
    developerRole?: string;
  };
  const board = await readBoard();

  if (typeof body.developerName === "string" && body.developerName.trim()) {
    board.developerName = body.developerName.trim();
  }
  if (typeof body.developerRole === "string" && body.developerRole.trim()) {
    board.developerRole = body.developerRole.trim();
  }

  await writeBoard(board);
  return NextResponse.json(board);
}
