"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { RefreshPlannerDay } from "./refresh-planner-day";
import { TaskCompletionProvider } from "./tarefas/task-completion";
import styles from "./life-os.module.css";

const destinations = [
  { href: "/dashboard", label: "Dashboard", path: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z" },
  { href: "/calendario", label: "Calendário", path: "M8 3v4m8-4v4M4 10h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" },
  { href: "/tarefas", label: "Tarefas", path: "M4 13l3-7h10l3 7v5H4zM4 13h5l1.5 2h3l1.5-2h5" },
] as const;

export function PlannerLayout({ current, title, account, headerAction, today, scope, deleted, children }: {
  current: (typeof destinations)[number]["href"];
  title: string;
  account: ReactNode;
  headerAction?: ReactNode;
  today: string;
  scope: string;
  deleted?: boolean;
  children: ReactNode;
}) {
  const isDashboard = current === "/dashboard";
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={styles.planner} data-expanded={expanded} data-dashboard={isDashboard}>
      <RefreshPlannerDay today={today} />
      <a className={styles.skipLink} href="#planner-content">Ir para o conteúdo</a>
      <aside className={styles.sidebar}>
        <div className={styles.dashboardBrand} aria-hidden="true">
          <div className={styles.dashboardBrandText}>
            <strong>Life OS</strong>
            <span>Planejamento pessoal</span>
          </div>
          <span className={styles.brandMark}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
              strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="8" />
              <path d="m15.5 8.5-2 5-5 2 2-5z" />
            </svg>
          </span>
        </div>
        <button type="button" className={styles.sidebarToggle} aria-expanded={expanded}
          aria-controls="planner-nav" aria-label={expanded ? "Recolher navegação" : "Expandir navegação"}
          onClick={() => setExpanded((value) => !value)}>
          <span aria-hidden="true" className={expanded ? styles.chevronBack : styles.chevronForward} />
        </button>
        <nav id="planner-nav" className={styles.plannerNav} aria-label="Navegação principal">
          {destinations.map(({ href, label, path }) => (
            <Link key={href} href={href} prefetch={false}
              aria-label={label} aria-current={current === href ? "page" : undefined}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d={path} />
              </svg>
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <main id="planner-content" tabIndex={-1} className={styles.plannerMain}>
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
      </main>
    </div>
  );
}
