import { DashboardProgress } from "@/app/dashboard/dashboard-progress";
import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { civilLabel, civilWeek, isCivilDate, timeInSaoPaulo, todayInSaoPaulo } from "@/lib/planner-dates";
import { getAuthorizedSession } from "@/lib/supabase/server";
import { PlannerLayout } from "@/app/planner-layout";
import { LogoutForm } from "@/app/tarefas/logout-form";
import { TaskEditor } from "@/app/tarefas/task-editor";
import styles from "@/app/life-os.module.css";
import { DashboardCards } from "@/app/dashboard/dashboard-cards";
import { getDailyTasks, readDashboardTasks } from "@/app/dashboard/daily-tasks";
import dashboard from "@/app/dashboard/dashboard.module.css";

export const metadata: Metadata = { title: "Dashboard" };

const fullDate = { weekday: "long", day: "numeric", month: "long", year: "numeric" } as const;

export default async function DashboardPage({ searchParams }: {
  searchParams: Promise<{ dia?: string | string[]; tarefa?: string | string[]; excluida?: string }>;
}) {
  const session = await getAuthorizedSession();
  if (!session) redirect("/login");

  const query = await searchParams;
  const now = new Date();
  const today = todayInSaoPaulo(now);
  const days = civilWeek(today);
  const selected = isCivilDate(query.dia) && days.includes(query.dia) ? query.dia : today;
  const href = selected === today ? "/dashboard" : "/dashboard?dia=" + selected;
  const editorHref = href + (href.includes("?") ? "&" : "?") + "tarefa=";
  const records = await readDashboardTasks(session, selected, today);
  const daily = records && getDailyTasks(records, selected, today);

  const hour = Number(timeInSaoPaulo(now.toISOString()).slice(0, 2));
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const name = session.user.user_metadata.full_name ?? session.user.user_metadata.name;
  const firstName = typeof name === "string" ? name.trim().split(/\s+/)[0] : "";
  const dateLabel = civilLabel(selected, fullDate);

  return (
    <PlannerLayout current="/dashboard" title="Dashboard" account={<LogoutForm />} today={today} scope={href}
      deleted={query.excluida === "1"}>
      <div className={dashboard.overview}>
        <section className={dashboard.summary} aria-labelledby="dashboard-greeting">
          <div className={dashboard.summaryHeader}>
            <span className={dashboard.dateNumber} aria-hidden="true">{Number(selected.slice(8))}</span>
            <div className={dashboard.summaryText}>
              <h1 id="dashboard-greeting" className={dashboard.greeting}>{greeting}{firstName && ", " + firstName}</h1>
              <time dateTime={selected} className={dashboard.date}>{dateLabel}</time>
            </div>
            <Image className={dashboard.capy} src="/capy-completa.png" width={1254} height={1254}
              sizes="(min-width: 900px) 144px, 96px" loading="eager" alt="" />
          </div>
          <nav aria-label="Faixa semanal">
            <ol className={dashboard.days}>
              {days.map((day) => (
                <li key={day}>
                  <Link className={dashboard.day} href={day === today ? "/dashboard" : "/dashboard?dia=" + day}
                    prefetch={true} scroll={false}
                    aria-current={day === selected ? "true" : undefined}
                    aria-label={civilLabel(day, fullDate) + (day === today ? ", hoje" : "")}>
                    <span>{civilLabel(day, { weekday: "short" }).replace(/\.$/, "")}</span>
                    <span className={dashboard.dayNumber}>{Number(day.slice(8))}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        </section>
        <DashboardProgress planned={daily?.planned ?? null} />
      </div>

      {daily ? <DashboardCards agenda={daily.agenda} tasks={daily.tasks}
        today={today} editorHref={editorHref} /> : (
        <p className={styles.error} role="alert">
          Não foi possível carregar o resumo do dia. <a href={href}>Tentar novamente</a>
        </p>
      )}
      <Suspense fallback={<p role="status">Carregando editor…</p>}>
        <TaskEditor key={String(query.tarefa)} session={session} selection={query.tarefa}
        closeHref={href} initialDay={selected} />
      </Suspense>
    </PlannerLayout>
  );
}
