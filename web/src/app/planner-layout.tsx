import type { ReactNode } from "react";
import { RefreshPlannerDay } from "./refresh-planner-day";
import { TaskCompletionProvider } from "./tarefas/task-completion";
import styles from "./life-os.module.css";

export function PlannerLayout({ current, title, account, headerAction, today, scope, deleted, children }: {
  current: "/dashboard" | "/calendario" | "/tarefas";
  title: string;
  account: ReactNode;
  headerAction?: ReactNode;
  today: string;
  scope: string;
  deleted?: boolean;
  children: ReactNode;
}) {
  const isDashboard = current === "/dashboard";

  return (
      <>
        <RefreshPlannerDay today={today} />
        {isDashboard ? (
          <header className={styles.dashboardHeader}>
            <span>Life OS</span>
            {headerAction}
          </header>
        ) : (
          <header className={styles.header}>
            <h1>{title}</h1>
            {account}
          </header>
        )}
        {deleted && <p className={styles.success} role="status">Tarefa excluída.</p>}
        <TaskCompletionProvider scope={scope}>{children}</TaskCompletionProvider>
        {isDashboard && <footer className={styles.dashboardAccount}>{account}</footer>}
      </>
  );
}
