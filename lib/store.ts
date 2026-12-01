import fs from "node:fs/promises";
import path from "node:path";
import { Redis } from "@upstash/redis";
import type { BoardData, Task, TaskPriority, TaskStatus } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const BOARD_FILE = path.join(DATA_DIR, "board.json");
const REDIS_KEY = "tasktracker:board";

function getRedisClient(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (url && token) {
    return new Redis({ url, token });
  }
  return null;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createInitialBoard(): BoardData {
  return {
    developerName: "Pranav Khandelwal",
    developerRole: "Developer",
    currentFocus: {
      title: "Available — pick a task or update what you're working on",
      details: "",
      status: "available",
      activeTaskId: null,
      updatedAt: new Date().toISOString(),
    },
    people: [],
    tasks: [],
  };
}

/**
 * Automatically rolls over any unfinished tasks (assigned, in_progress, review)
 * from previous days into today's "in_progress" column, while leaving "done"
 * tasks on the date they were completed so past dates remain an accurate log.
 */
function applyDailyRollover(board: BoardData): boolean {
  const today = getLocalDateKey();
  let changed = false;

  for (const task of board.tasks) {
    if (!task.taskDate) {
      task.taskDate = getLocalDateKey(new Date(task.createdAt));
      changed = true;
    }

    if (task.status !== "done" && task.taskDate < today) {
      if (!task.carriedFromDate) {
        task.carriedFromDate = task.taskDate;
      }
      task.taskDate = today;
      task.status = "in_progress";
      task.updatedAt = new Date().toISOString();
      changed = true;
    }
  }

  return changed;
}

export async function readBoard(): Promise<BoardData> {
  const redis = getRedisClient();

  if (redis) {
    const existing = await redis.get<BoardData>(REDIS_KEY);
    if (existing) {
      if (applyDailyRollover(existing)) {
        await redis.set(REDIS_KEY, existing);
      }
      return existing;
    }
    const initial = createInitialBoard();
    await redis.set(REDIS_KEY, initial);
    return initial;
  }

  // Local filesystem fallback for development
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(BOARD_FILE, "utf-8");
    const board = JSON.parse(raw) as BoardData;
    if (applyDailyRollover(board)) {
      await writeBoard(board);
    }
    return board;
  } catch {
    const initial = createInitialBoard();
    await writeBoard(initial);
    return initial;
  }
}

export async function writeBoard(data: BoardData): Promise<void> {
  const redis = getRedisClient();

  if (redis) {
    await redis.set(REDIS_KEY, data);
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${BOARD_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, BOARD_FILE);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function nextTaskId(tasks: Task[]): string {
  let max = 100;
  for (const t of tasks) {
    const match = /^TSK-(\d+)$/.exec(t.id);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > max) max = n;
    }
  }
  return `TSK-${max + 1}`;
}

export function isValidStatus(value: unknown): value is TaskStatus {
  return (
    value === "assigned" ||
    value === "in_progress" ||
    value === "review" ||
    value === "done"
  );
}

export function isValidPriority(value: unknown): value is TaskPriority {
  return (
    value === "urgent" ||
    value === "high" ||
    value === "normal" ||
    value === "low"
  );
}
