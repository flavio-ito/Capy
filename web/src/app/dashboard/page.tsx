import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { civilLabel, civilWeek, isCivilDate, timeInSaoPaulo, todayInSaoPaulo } from "@/lib/planner-dates";
import { getAuthorizedSession } from "@/lib/supabase/server";
import { PlannerLayout } from "../planner-layout";
import { LogoutForm } from "../tarefas/logout-form";
import { TaskEditor } from "../tarefas/task-editor";
import styles from "../life-os.module.css";
import { DashboardCards } from "./dashboard-cards";
import { getDailyTasks, readDashboardTasks } from "./daily-tasks";
import dashboard from "./dashboard.module.css";

export const metadata: Metadata = { title: "Dashboard" };

const fullDate = { weekday: "long", day: "numeric", month: "long" } as const;
const dayAndMonth = { day: "numeric", month: "long" } as const;

function periodLabel(first: string, last: string) {
  if (first.slice(0, 7) === last.slice(0, 7)) {
    return Number(first.slice(8)) + "–" + civilLabel(last, dayAndMonth);
  }
  const crossesYear = first.slice(0, 4) !== last.slice(0, 4);
  const options = crossesYear ? { ...dayAndMonth, year: "numeric" } as const : dayAndMonth;
  return civilLabel(first, options) + " a " + civilLabel(last, options);
}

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
      deleted={query.excluida === "1"} headerAction={<Link className={dashboard.newTask} href={editorHref + "nova"}
        prefetch={false} scroll={false}>Nova tarefa</Link>}>
      <section className={dashboard.summary} aria-labelledby="dashboard-greeting">
        <h1 id="dashboard-greeting" className={dashboard.greeting}>{greeting}{firstName && ", " + firstName}</h1>
        <time dateTime={selected} className={dashboard.date}>{dateLabel}</time>
        <Image className={dashboard.capy} src="/capy-completa.png" width={1254} height={1254}
          sizes="(min-width: 900px) 100px, 60px" alt="" />
        <div className={dashboard.progress} aria-live="polite" aria-atomic="true">
          <p className={dashboard.progressLabel}>Tarefas do dia</p>
          {!daily ? <p>Progresso indisponível</p> : daily.total === 0 ? <p>Nenhuma tarefa planejada</p> : (
            <>
              <p className={dashboard.percent}>{Math.round(100 * daily.completed / daily.total)}%</p>
              <p>{daily.completed} de {daily.total} {daily.total === 1 ? "concluída" : "concluídas"}</p>
            </>
          )}
        </div>
      </section>

      <nav className={dashboard.week} aria-label="Faixa semanal">
        <p className={dashboard.period}>{periodLabel(days[0], days[days.length - 1])}</p>
        <ol className={dashboard.days}>
          {days.map((day) => (
            <li key={day}>
              <Link className={dashboard.day} href={day === today ? "/dashboard" : "/dashboard?dia=" + day}
                prefetch={false} scroll={false}
                aria-current={day === selected ? "true" : undefined}
                aria-label={civilLabel(day, fullDate) + (day === today ? ", hoje" : "")}>
                <span>{civilLabel(day, { weekday: "short" }).replace(/\.$/, "")}</span>
                <span className={dashboard.dayNumber}>{Number(day.slice(8))}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      {daily ? <DashboardCards agenda={daily.agenda} tasks={daily.tasks}
        today={today} dateLabel={dateLabel} editorHref={editorHref} /> : (
        <p className={styles.error} role="alert">
          Não foi possível carregar o resumo do dia. <a href={href}>Tentar novamente</a>
        </p>
      )}
      <TaskEditor key={String(query.tarefa)} session={session} selection={query.tarefa}
        closeHref={href} initialDay={selected} />
    </PlannerLayout>
  );
}
