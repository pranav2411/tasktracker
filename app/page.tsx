import { readBoard } from "@/lib/store";
import { TaskTrackerApp } from "@/components/TaskTrackerApp";

export const dynamic = "force-dynamic";

export default async function TeamBoardPage() {
  const initialBoard = await readBoard();
  return <TaskTrackerApp initialBoard={initialBoard} isDeveloper={false} />;
}
