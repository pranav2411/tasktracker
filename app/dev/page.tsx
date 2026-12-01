import { isDeveloperAuthenticated } from "@/lib/auth";
import { readBoard } from "@/lib/store";
import { DevLoginGate } from "@/components/DevLoginGate";
import { TaskTrackerApp } from "@/components/TaskTrackerApp";

export const dynamic = "force-dynamic";

export default async function DevWorkspacePage() {
  const [board, authenticated] = await Promise.all([
    readBoard(),
    isDeveloperAuthenticated(),
  ]);

  if (!authenticated) {
    return <DevLoginGate developerName={board.developerName} />;
  }

  return <TaskTrackerApp initialBoard={board} isDeveloper={true} />;
}
