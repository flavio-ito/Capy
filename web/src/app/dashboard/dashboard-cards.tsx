import { civilLabel, timeInSaoPaulo } from "@/lib/planner-dates";
import type { ScheduledTask } from "@/lib/tasks";
import { TaskRow } from "../tarefas/task-row";
import styles from "../life-os.module.css";
import dashboard from "./dashboard.module.css";

export function DashboardCards({ agenda, tasks, today, editorHref }: {
  agenda: ScheduledTask[];
  tasks: ScheduledTask[];
  today: string;
  editorHref: string;
}) {
  return (
    <div className={dashboard.cards}>
      <section className={styles.card + " " + dashboard.card} aria-labelledby="dashboard-agenda">
        <h2 id="dashboard-agenda">Agenda</h2>
        {agenda.length > 0 ? (
          <ul className={styles.tasks}>
            {agenda.map((task) => (
              <TaskRow key={task.id} task={task} today={today} href={editorHref + task.id}
                time={task.starts_at ? timeInSaoPaulo(task.starts_at) : undefined}>
                {task.ends_at && <span className={styles.taskMeta}>Até {timeInSaoPaulo(task.ends_at)}</span>}
              </TaskRow>
            ))}
          </ul>
        ) : <p className={styles.empty}>Sem eventos hoje.</p>}
      </section>
      <section className={styles.card + " " + dashboard.card} aria-labelledby="dashboard-tasks">
        <h2 id="dashboard-tasks">Tarefas</h2>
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
      <section className={styles.card + " " + dashboard.card} aria-labelledby="dashboard-water">
        <h2 id="dashboard-water">Água</h2>
        <div className={dashboard.waterDrops} aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <span key={index} className={dashboard.waterDrop} />
          ))}
        </div>
        <p className={dashboard.waterCount}>0 de 8 copos</p>
      </section>
    </div>
  );
}
