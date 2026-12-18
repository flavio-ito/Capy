"use client";

import { civilLabel, timeInSaoPaulo } from "@/lib/planner-dates";
import { taskGroup, type ScheduledTask } from "@/lib/tasks";
import styles from "../life-os.module.css";
import { useOptimisticCompletion } from "./task-completion";
import { TaskRow } from "./task-row";

const shortDate = { day: "numeric", month: "short", year: "numeric" } as const;
const groups = [
  { value: "overdue", label: "Atrasadas" },
  { value: "pending", label: "Pendentes" },
  { value: "done", label: "Concluídas" },
] as const;

export function TaskGroups({ tasks, today, hrefPrefix, selected }: {
  tasks: ScheduledTask[];
  today: string;
  hrefPrefix: string;
  selected?: string;
}) {
  const optimistic = useOptimisticCompletion();
  return groups.map(({ value, label }) => {
    const items = tasks.filter((task) => taskGroup(optimistic?.id === task.id ? {
      ...task, completed_at: optimistic.completed ? task.updated_at : null,
    } : task, today) === value);
    if (items.length === 0) return null;
    return (
      <section key={value} className={styles.taskGroup} aria-labelledby={"tasks-" + value}>
        <h3 id={"tasks-" + value}>{label}</h3>
        <ul className={styles.tasks}>
          {items.map((task) => (
            <TaskRow key={task.id} task={task} today={today} href={hrefPrefix + task.id}
              selected={selected === task.id}>
              <span className={styles.taskMeta}>
                {!task.planned_date && !task.due_date && "Sem data"}
                {task.planned_date && (
                  <>Planejamento: {civilLabel(task.planned_date, shortDate)}
                    {task.starts_at && task.ends_at
                      ? " · " + timeInSaoPaulo(task.starts_at) + "–" + timeInSaoPaulo(task.ends_at)
                      : " · Dia inteiro"}</>
                )}
                {task.due_date && (task.planned_date ? " · " : "") + "Prazo: " + civilLabel(task.due_date, shortDate)}
              </span>
            </TaskRow>
          ))}
        </ul>
      </section>
    );
  });
}
