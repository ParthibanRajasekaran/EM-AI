export enum TaskStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in-progress',
  DONE = 'done',
  BLOCKED = 'blocked',
}

export interface Task {
  id: string;
  text: string;
  status: TaskStatus;
  linkedOkrId?: string;
  priority: number;
  effort: 'S' | 'M' | 'L';
  createdAt: string;
  updatedAt: string;
}

export interface Reflection {
  wentWell: string;
  couldBeImproved: string;
}

export interface DailyLog {
  date: string;
  tasks: Task[];
  reflection: Reflection;
}

export interface KeyResult {
  id:string;
  text: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OKR {
  id: string;
  objective: string;
  keyResults: KeyResult[];
  createdAt: string;
  updatedAt: string;
  cadence: 'quarterly' | 'half-yearly' | 'annually';
}

export interface OkrProgress {
  okrId: string;
  objective: string;
  totalLinkedTasks: number;
  completedLinkedTasks: number;
}

export interface WeeklyStats {
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  effortDistribution: { S: number; M: number; L: number };
  okrProgress: OkrProgress[];
  startDate: string;
  endDate: string;
}