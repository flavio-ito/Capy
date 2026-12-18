"use client";

import type { CSSProperties } from "react";
import type { ScheduledTask } from "@/lib/tasks";
import layout from "../life-os.module.css";
import { useOptimisticCompletion } from "../tarefas/task-completion";
import styles from "./dashboard.module.css";

export function DashboardProgress({ planned }: { planned: ScheduledTask[] | null }) {
  const optimistic = useOptimisticCompletion();
  const events = planned?.filter((task) => task.starts_at !== null) ?? null;
  const tasks = planned?.filter((task) => task.starts_at === null) ?? null;
  const completedEvents = events?.filter((task) =>
    optimistic?.id === task.id ? optimistic.completed : Boolean(task.completed_at)
  ).length ?? 0;
  const completedTasks = tasks?.filter((task) =>
    optimistic?.id === task.id ? optimistic.completed : Boolean(task.completed_at)
  ).length ?? 0;
  const totalEvents = events?.length ?? 0;
  const totalTasks = tasks?.length ?? 0;
  const total = totalEvents + totalTasks;
  const completed = completedEvents + completedTasks;
  const percent = total ? Math.round(100 * completed / total) : 0;

  return (
    <section className={layout.card + " " + styles.progress} aria-labelledby="dashboard-progress">
      <h2 id="dashboard-progress" className={styles.progressTitle}>Progresso do dia</h2>
      <div className={styles.progressBody} aria-live="polite" aria-atomic="true">
        <div className={styles.progressCenter}>
          <div className={styles.progressRing} style={{ "--progress": percent + "%" } as CSSProperties}>
            <span className={styles.percent} aria-hidden={planned === null || total === 0}>
              {planned && total ? percent + "%" : "—"}
            </span>
          </div>
          <p>{planned ? `${completed} de ${total} concluídos` : "Progresso indisponível"}</p>
        </div>
        <dl className={styles.progressStats}>
          <div><dt>Eventos</dt><dd>{planned ? `${completedEvents}/${totalEvents}` : "—"}</dd></div>
          <div><dt>Tarefas</dt><dd>{planned ? `${completedTasks}/${totalTasks}` : "—"}</dd></div>
          <div><dt>Treinos</dt><dd>0/0</dd></div>
        </dl>
      </div>
    </section>
  );
}
