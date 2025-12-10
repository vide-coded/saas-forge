import { readFile, writeFile } from "node:fs"

type TaskEntry = {
  id: number;
  phase: string;
  task: string;
  agent: string;
  status: 'in_progress' | 'completed' | 'blocked';
  dependencies?: number[];
  startedAt: string;
  completedAt?: string;
  files: string[];
  pr?: string;
  notes?: string;
};

type HistoryData = {
  tasks: TaskEntry[];
  metrics: {
    totalTasks: number;
    completed: number;
    inProgress: number;
    remaining: number;
    totalPRs: number;
  };
  lastUpdated: string;
};

export async function updateHistory(task: {
  id?: number;
  phase: string;
  task: string;
  agent: string;
  status: 'in_progress' | 'completed' | 'blocked';
  dependencies?: number[];
  startedAt?: string;
  completedAt?: string;
  files: string[];
  pr?: string;
  notes?: string;
}) {
  const history = JSON.parse(
    await readFile('.github/project/history.json', 'utf8')
  ) as HistoryData;
  
  const taskId = task.id || history.tasks.length + 1;
  const existingTaskIndex = history.tasks.findIndex(t => t.id === taskId);
  
  const taskEntry = {
    id: taskId,
    ...task,
    startedAt: task.startedAt || new Date().toISOString(),
    completedAt: task.status === 'completed' ? new Date().toISOString() : undefined,
  };
  
  if (existingTaskIndex >= 0) {
    history.tasks[existingTaskIndex] = taskEntry;
  } else {
    history.tasks.push(taskEntry);
  }
  
  // Update metrics
  history.metrics.totalTasks = history.tasks.length;
  history.metrics.completed = history.tasks.filter(t => t.status === 'completed').length;
  history.metrics.inProgress = history.tasks.filter(t => t.status === 'in_progress').length;
  history.metrics.remaining = history.metrics.totalTasks - history.metrics.completed;
  
  if (task.pr) {
    history.metrics.totalPRs++;
  }
  
  history.lastUpdated = new Date().toISOString();
  
  await writeFile(
    '.github/project/history.json',
    JSON.stringify(history, null, 2)
  );
}