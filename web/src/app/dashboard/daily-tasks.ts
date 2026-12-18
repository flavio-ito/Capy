import type { getAuthorizedSession } from "@/lib/supabase/server";
import { comparePlannedTasks, taskScheduleFields, type ScheduledTask } from "@/lib/tasks";

export async function readDashboardTasks(
  session: NonNullable<Awaited<ReturnType<typeof getAuthorizedSession>>>,
  selected: string,
  today: string,
) {
  const tasks: ScheduledTask[] = [];
  const batchSize = 500;
  let lastId: string | undefined;
  const filters = ["planned_date.eq." + selected, "and(starts_at.is.null,due_date.eq." + selected + ")"];
  if (selected === today) filters.push("and(starts_at.is.null,due_date.lt." + today + ",completed_at.is.null)");

  while (true) {
    let query = session.supabase.from("tasks").select(taskScheduleFields)
      .eq("owner_id", session.user.id).or(filters.join(",")).order("id").limit(batchSize);
    if (lastId) query = query.gt("id", lastId);
    const { data, error } = await query;
    if (error) return null;

    tasks.push(...data);
    if (data.length < batchSize) return tasks;
    lastId = data[data.length - 1].id;
  }
}

export function getDailyTasks(records: ScheduledTask[], selected: string, today: string) {
  const distinct = Array.from(new Map(records.map((task) => [task.id, task])).values());
  const agenda = distinct.filter((task) => task.starts_at !== null && task.planned_date === selected)
    .sort(comparePlannedTasks);
  const untimed = distinct.filter((task) => task.starts_at === null);
  const planned = untimed.filter((task) => task.planned_date === selected).sort(comparePlannedTasks);
  const byDueDate = untimed.filter((task) => task.planned_date !== selected &&
    (task.due_date === selected ||
      (selected === today && task.due_date && task.due_date < today && !task.completed_at)));
  byDueDate.sort((left, right) => (
    Number(right.due_date === selected) - Number(left.due_date === selected) ||
    (left.due_date ?? "").localeCompare(right.due_date ?? "") ||
    left.title.localeCompare(right.title, "pt-BR")
  ));

  return { agenda, tasks: [...planned, ...byDueDate], planned: [...agenda, ...planned] };
}
