import { civilLabel, timeInSaoPaulo } from "@/lib/planner-dates";
import type { ScheduledTask } from "@/lib/tasks";
import { TaskRow } from "../tarefas/task-row";
import styles from "../life-os.module.css";
import dashboard from "./dashboard.module.css";

export function DashboardCards({ agenda, tasks, today, dateLabel, editorHref }: {
  agenda: ScheduledTask[];
  tasks: ScheduledTask[];
  today: string;
  dateLabel: string;
  editorHref: string;
}) {
  return (
    <div className={dashboard.cards}>
      <section className={styles.card + " " + dashboard.card} aria-labelledby="dashboard-agenda">
        <h2 id="dashboard-agenda">Agenda</h2>
        <p className={dashboard.date}>{dateLabel}</p>
        {agenda.length > 0 ? (
          <ul className={styles.tasks}>
            {agenda.map((task) => (
              <TaskRow key={task.id} task={task} today={today} href={editorHref + task.id}
                time={task.starts_at ? timeInSaoPaulo(task.starts_at) : "Dia inteiro"}>
                {task.ends_at && <span className={styles.taskMeta}>Até {timeInSaoPaulo(task.ends_at)}</span>}
              </TaskRow>
            ))}
          </ul>
        ) : <p className={styles.empty}>Nenhuma tarefa planejada</p>}
      </section>
      <section className={styles.card + " " + dashboard.card} aria-labelledby="dashboard-tasks">
        <h2 id="dashboard-tasks">Tarefas</h2>
        <p className={styles.taskMeta}>Planejamento e prazos</p>
        {tasks.length > 0 ? (
          <ul className={styles.tasks}>
            {tasks.map((task) => (
              <TaskRow key={task.id} task={task} today={today} href={editorHref + task.id}>
                {task.due_date && (
                  <span className={styles.taskMeta}>Prazo: {civilLabel(task.due_date, { day: "numeric", month: "short" })}</span>
                )}
              </TaskRow>
            ))}
          </ul>
        ) : <p className={styles.empty}>Nenhuma tarefa neste dia</p>}
      </section>
    </div>
  );
}
