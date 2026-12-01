export type TaskStatus = "assigned" | "in_progress" | "review" | "done";

export type TaskPriority = "urgent" | "high" | "normal" | "low";

export type FocusState = "deep_work" | "in_review" | "blocked" | "available";

export interface Person {
  id: string;
  name: string;
  role: string;
  isManager: boolean;
  initials: string;
}

export interface CurrentFocus {
  title: string;
  details: string;
  status: FocusState;
  activeTaskId: string | null;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedByName: string;
  assignedByRole: string;
  isFromManager: boolean;
  tags: string[];
  taskDate: string; // YYYY-MM-DD in local time
  carriedFromDate?: string | null;
  dueDate: string | null;
  devNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface BoardData {
  developerName: string;
  developerRole: string;
  currentFocus: CurrentFocus;
  people: Person[];
  tasks: Task[];
}
