import { NextResponse } from "next/server";
import { isDeveloperAuthenticated } from "@/lib/auth";
import {
  getInitials,
  getLocalDateKey,
  isValidPriority,
  isValidStatus,
  nextTaskId,
  readBoard,
  writeBoard,
} from "@/lib/store";
import type { Task } from "@/lib/types";

interface IncomingTaskItem {
  title?: string;
  description?: string;
  priority?: string;
  tags?: string[];
  dueDate?: string | null;
}

export async function POST(request: Request) {
  const body = (await request.json()) as IncomingTaskItem & {
    status?: string;
    taskDate?: string;
    assignedByName?: string;
    assignedByRole?: string;
    isFromManager?: boolean;
    tasks?: IncomingTaskItem[];
  };

  const assignedByName =
    typeof body.assignedByName === "string" ? body.assignedByName.trim() : "";
  if (!assignedByName) {
    return NextResponse.json(
      { error: "Assigner name is required" },
      { status: 400 }
    );
  }

  const rawItems: IncomingTaskItem[] = Array.isArray(body.tasks)
    ? body.tasks
    : [
        {
          title: body.title,
          description: body.description,
          priority: body.priority,
          tags: body.tags,
          dueDate: body.dueDate,
        },
      ];

  const validItems = rawItems
    .map((item) => ({
      title: typeof item.title === "string" ? item.title.trim() : "",
      description:
        typeof item.description === "string" ? item.description.trim() : "",
      priority: isValidPriority(item.priority) ? item.priority : "normal",
      tags: Array.isArray(item.tags)
        ? item.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 5)
        : [],
      dueDate:
        typeof item.dueDate === "string" && item.dueDate ? item.dueDate : null,
    }))
    .filter((item) => item.title.length > 0);

  if (validItems.length === 0) {
    return NextResponse.json(
      { error: "At least one task title is required" },
      { status: 400 }
    );
  }

  const isDev = await isDeveloperAuthenticated();
  // Only the authenticated developer can add tasks to non-"assigned" columns.
  const targetStatus =
    isDev && isValidStatus(body.status) ? body.status : "assigned";

  const board = await readBoard();
  const isSelfTask =
    assignedByName.toLowerCase() === board.developerName.toLowerCase();

  const existingPerson = board.people.find(
    (p) => p.name.toLowerCase() === assignedByName.toLowerCase()
  );

  const role = isSelfTask
    ? board.developerRole
    : typeof body.assignedByRole === "string" && body.assignedByRole.trim()
      ? body.assignedByRole.trim()
      : existingPerson?.role || "Teammate";

  const isManager = isSelfTask
    ? false
    : typeof body.isFromManager === "boolean"
      ? body.isFromManager
      : existingPerson?.isManager ?? role.toLowerCase().includes("manager");

  if (!isSelfTask && !existingPerson) {
    board.people.push({
      id: `person-${Date.now()}`,
      name: assignedByName,
      role,
      isManager,
      initials: getInitials(assignedByName),
    });
  }

  const taskDate =
    typeof body.taskDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.taskDate)
      ? body.taskDate
      : getLocalDateKey();

  const now = new Date().toISOString();
  const createdTasks: Task[] = [];

  for (const item of validItems) {
    const newTask: Task = {
      id: nextTaskId(board.tasks),
      title: item.title,
      description: item.description,
      status: targetStatus,
      priority: item.priority,
      assignedByName: isSelfTask
        ? board.developerName
        : existingPerson?.name || assignedByName,
      assignedByRole: role,
      isFromManager: isManager,
      tags: item.tags,
      taskDate,
      carriedFromDate: null,
      dueDate: item.dueDate,
      devNote: "",
      createdAt: now,
      updatedAt: now,
    };
    board.tasks.unshift(newTask);
    createdTasks.push(newTask);
  }

  await writeBoard(board);

  return NextResponse.json(
    { tasks: createdTasks, task: createdTasks[0], board },
    { status: 201 }
  );
}
