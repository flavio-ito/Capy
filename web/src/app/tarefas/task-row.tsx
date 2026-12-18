import type { ReactNode } from "react";
import { taskStatus, type ScheduledTask } from "@/lib/tasks";
import { CompletionButton } from "./task-completion";
import { TaskLink } from "./task-link";
import styles from "../life-os.module.css";

export function TaskRow({ task, today, href, selected, time, children }: {
  task: ScheduledTask;
  today: string;
  href: string;
  selected?: boolean;
  time?: string;
  children?: ReactNode;
}) {
  const completed = Boolean(task.completed_at);
  const status = completed ? null : taskStatus(task, today);
  return (
    <li className={styles.taskRow} data-timed={Boolean(time)}>
      <CompletionButton id={task.id} title={task.title} completed={completed} version={task.updated_at} />
      {time && <span className={styles.taskTime}>{time}</span>}
      <TaskLink id={task.id} href={href} title={task.title} completed={completed} selected={selected}>
        {children}
        {status && <span className={styles.taskStatus} data-overdue={status === "Atrasada"}>{status}</span>}
      </TaskLink>
    </li>
  );
}
