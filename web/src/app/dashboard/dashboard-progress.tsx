"use client";

import type { ScheduledTask } from "@/lib/tasks";
import { useOptimisticCompletion } from "../tarefas/task-completion";
import styles from "./dashboard.module.css";

export function DashboardProgress({ agenda }: { agenda: ScheduledTask[] | null }) {
  const optimistic = useOptimisticCompletion();
  const completed = agenda?.filter((task) =>
    optimistic?.id === task.id ? optimistic.completed : Boolean(task.completed_at)
  ).length ?? 0;

  return (
    <div className={styles.progress} aria-live="polite" aria-atomic="true">
      <p className={styles.progressLabel}>Tarefas do dia</p>
      {!agenda ? <p>Progresso indisponível</p> : agenda.length === 0 ? <p>Nenhuma tarefa planejada</p> : (
        <>
          <p className={styles.percent}>{Math.round(100 * completed / agenda.length)}%</p>
          <p>{completed} de {agenda.length} {agenda.length === 1 ? "concluída" : "concluídas"}</p>
        </>
      )}
    </div>
  );
}