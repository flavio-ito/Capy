export const taskIdPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export const taskEditorFields = "id, title, description, planned_date, starts_at, ends_at, due_date, updated_at";

export type TaskRecord = {
  id: string;
  title: string;
  description: string | null;
  planned_date: string | null;
  starts_at: string | null;
  ends_at: string | null;
  due_date: string | null;
  updated_at: string;
};

export const taskScheduleFields = "id, title, completed_at, planned_date, due_date, starts_at, ends_at, updated_at";

export type ScheduledTask = Omit<TaskRecord, "description"> & {
  completed_at: string | null;
};

export function taskGroup(task: ScheduledTask, today: string) {
  if (task.completed_at) return "done";
  return task.due_date && task.due_date < today ? "overdue" : "pending";
}

export function taskStatus(task: ScheduledTask, today: string) {
  const group = taskGroup(task, today);
  if (group === "done") return "Concluída";
  if (group === "overdue") return "Atrasada";
  return task.due_date === today ? "Vence hoje" : null;
}

export function comparePlannedTasks(left: ScheduledTask, right: ScheduledTask) {
  const leftTime = left.starts_at ? Date.parse(left.starts_at) : -Infinity;
  const rightTime = right.starts_at ? Date.parse(right.starts_at) : -Infinity;
  return leftTime - rightTime || left.title.localeCompare(right.title, "pt-BR");
}
