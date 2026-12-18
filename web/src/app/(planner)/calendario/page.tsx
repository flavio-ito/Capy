import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { civilLabel, isCivilDate, todayInSaoPaulo } from "@/lib/planner-dates";
import { getAuthorizedSession } from "@/lib/supabase/server";
import { taskScheduleFields } from "@/lib/tasks";
import { PlannerLayout } from "@/app/planner-layout";
import { LogoutForm } from "@/app/tarefas/logout-form";
import { TaskDialog } from "@/app/tarefas/task-dialog";
import { TaskEditor } from "@/app/tarefas/task-editor";
import { TaskLink } from "@/app/tarefas/task-link";
import { calendarHref, monthGrid, type DayEntry } from "@/app/calendario/calendar-data";
import { CalendarView } from "@/app/calendario/calendar-view";
import styles from "@/app/life-os.module.css";

export const metadata: Metadata = { title: "Calendário" };

async function SchedulePicker({ session, day, page }: {
  session: NonNullable<Awaited<ReturnType<typeof getAuthorizedSession>>>;
  day: string;
  page: number;
}) {
  const pageSize = 40;
  const offset = (page - 1) * pageSize;
  const { data, error } = await session.supabase.from("tasks").select("id, title, due_date")
    .eq("owner_id", session.user.id).is("planned_date", null).is("completed_at", null)
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(offset, offset + pageSize);

  return (
    <TaskDialog title="Agendar tarefa existente" closeHref={calendarHref(day)}>
      {error ? (
        <p className={styles.error} role="alert">
          Não foi possível carregar as tarefas sem planejamento.{" "}
          <a href={calendarHref(day, undefined, page)}>Tentar novamente</a>
        </p>
      ) : data?.length ? (
        <ul className={styles.tasks}>
          {data.slice(0, pageSize).map((task) => (
            <li key={task.id}>
              <TaskLink id={task.id} href={calendarHref(day, task.id, page)} title={task.title} completed={false}>
                {task.due_date && (
                  <span className={styles.taskMeta}>Prazo: {civilLabel(task.due_date, { day: "numeric", month: "short" })}</span>
                )}
              </TaskLink>
            </li>
          ))}
        </ul>
      ) : <p className={styles.empty}>Nenhuma tarefa sem planejamento nesta página.</p>}
      {!error && (page > 1 || (data?.length ?? 0) > pageSize) && (
        <nav aria-label="Páginas de tarefas sem planejamento" className={styles.pagination}>
          {page > 1 && <Link href={calendarHref(day, undefined, page - 1)} scroll={false}>Página anterior</Link>}
          {(data?.length ?? 0) > pageSize && (
            <Link href={calendarHref(day, undefined, page + 1)} scroll={false}>Próxima página</Link>
          )}
        </nav>
      )}
      <div className={styles.formActions}>
        <Link className={styles.secondary} href={calendarHref(day)} scroll={false} replace>Fechar</Link>
      </div>
    </TaskDialog>
  );
}

async function readCalendar(session: NonNullable<Awaited<ReturnType<typeof getAuthorizedSession>>>, dates: string[]) {
  const first = dates[0];
  const last = dates[dates.length - 1];
  const entries = new Map(dates.map((day) => [day, [] as DayEntry[]]));
  const batchSize = 500;
  let lastId: string | undefined;

  while (true) {
    let query = session.supabase.from("tasks")
      .select(taskScheduleFields)
      .eq("owner_id", session.user.id)
      .or("and(planned_date.gte." + first + ",planned_date.lte." + last +
        "),and(due_date.gte." + first + ",due_date.lte." + last + ")")
      .order("id").limit(batchSize);
    if (lastId) query = query.gt("id", lastId);
    const { data, error } = await query;
    if (error || !data) return null;

    for (const task of data) {
      if (task.planned_date) entries.get(task.planned_date)?.push({
        task, planned: true, due: task.due_date === task.planned_date,
      });
      if (task.due_date && task.due_date !== task.planned_date) {
        entries.get(task.due_date)?.push({ task, planned: false, due: true });
      }
    }
    if (data.length < batchSize) return entries;
    lastId = data[data.length - 1].id;
  }
}

export default async function CalendarPage({ searchParams }: {
  searchParams: Promise<{ dia?: string | string[]; tarefa?: string | string[]; agendar?: string; excluida?: string }>;
}) {
  const session = await getAuthorizedSession();
  if (!session) redirect("/login");

  const query = await searchParams;
  const today = todayInSaoPaulo();
  const selected = isCivilDate(query.dia) ? query.dia : today;
  const month = selected.slice(0, 7);
  const days = monthGrid(month);
  const entries = await readCalendar(session, days.filter(isCivilDate));
  const closeHref = calendarHref(selected);
  const requestedPage = Number(query.agendar);
  const schedulePage = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1_000_000
    ? requestedPage : 0;

  return (
    <PlannerLayout current="/calendario" title="Calendário" account={<LogoutForm />} today={today} scope={closeHref}
      deleted={query.excluida === "1"}>
      <CalendarView today={today} initialDay={selected} entries={entries} />
      {schedulePage > 0 && !query.tarefa ? <SchedulePicker session={session} day={selected} page={schedulePage} /> : (
        <Suspense fallback={<p role="status">Carregando editor…</p>}>
          <TaskEditor key={String(query.tarefa)} session={session} selection={query.tarefa} closeHref={closeHref}
          initialDay={selected} schedule={schedulePage > 0} />
        </Suspense>
      )}
    </PlannerLayout>
  );
}
