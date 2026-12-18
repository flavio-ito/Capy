"use client";

import type { ScheduledTask } from "@/lib/tasks";
import { useOptimisticCompletion } from "../tarefas/task-completion";
import styles from "./dashboard.module.css";

export function DashboardProgress({ planned }: { planned: ScheduledTask[] | null }) {
  const optimistic = useOptimisticCompletion();
  const completed = planned?.filter((task) =>
    optimistic?.id === task.id ? optimistic.completed : Boolean(task.completed_at)
  ).length ?? 0;

  return (
    <div className={styles.progress} aria-live="polite" aria-atomic="true">
      <p className={styles.progressLabel}>Atividades planejadas</p>
      {!planned ? <p>Progresso indisponível</p> : planned.length === 0 ? <p>Nenhuma atividade planejada</p> : (
        <>
          <p className={styles.percent}>{Math.round(100 * completed / planned.length)}%</p>
          <p>{completed} de {planned.length} {planned.length === 1 ? "concluída" : "concluídas"}</p>
        </>
      )}
    </div>
  );
}
