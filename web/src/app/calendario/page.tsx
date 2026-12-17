import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { civilDay, civilKey, civilLabel, isCivilDate, timeInSaoPaulo, todayInSaoPaulo } from "@/lib/planner-dates";
import { getAuthorizedSession } from "@/lib/supabase/server";
import { comparePlannedTasks, taskScheduleFields, type ScheduledTask } from "@/lib/tasks";
import { PlannerLayout } from "../planner-layout";
import { LogoutForm } from "../tarefas/logout-form";
import { TaskDialog } from "../tarefas/task-dialog";
import { TaskEditor } from "../tarefas/task-editor";
import { TaskLink } from "../tarefas/task-link";
import { TaskRow } from "../tarefas/task-row";
import styles from "../life-os.module.css";

export const metadata: Metadata = { title: "Calendário" };

const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const fullDate = { weekday: "long", day: "numeric", month: "long" } as const;
type DayEntry = { task: ScheduledTask; planned: boolean; due: boolean };

function monthGrid(month: string) {
  const first = civilDay(month + "-01");
  const leading = (first.getUTCDay() + 6) % 7;
  const next = civilDay(month + "-01");
  next.setUTCMonth(next.getUTCMonth() + 1);
  next.setUTCDate(0);
  const length = Math.ceil((leading + next.getUTCDate()) / 7) * 7;
  return Array.from({ length }, (_, index) => {
    const date = civilDay(month + "-01");
    date.setUTCDate(1 - leading + index);
    return civilKey(date);
  });
}

function adjacentMonth(month: string, increment: number) {
  const date = civilDay(month + "-01");
  date.setUTCMonth(date.getUTCMonth() + increment);
  return civilKey(date);
}

function calendarHref(day: string, task?: string, schedulePage?: number) {
  const query = new URLSearchParams({ dia: day });
  if (task) query.set("tarefa", task);
  if (schedulePage) query.set("agendar", String(schedulePage));
  return "/calendario?" + query;
}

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
              <TaskLink href={calendarHref(day, task.id, page)} title={task.title} completed={false}>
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

function compareEntries(left: DayEntry, right: DayEntry) {
  const byPlanning = Number(right.planned) - Number(left.planned);
  if (byPlanning) return byPlanning;
  return left.planned
    ? comparePlannedTasks(left.task, right.task)
    : left.task.title.localeCompare(right.task.title, "pt-BR");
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
  const selectedEntries = entries?.get(selected)?.sort(compareEntries);
  const prev = adjacentMonth(month, -1);
  const next = adjacentMonth(month, 1);
  const closeHref = calendarHref(selected);
  const requestedPage = Number(query.agendar);
  const schedulePage = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1_000_000
    ? requestedPage : 0;

  return (
    <PlannerLayout current="/calendario" title="Calendário" account={<LogoutForm />} today={today} scope={closeHref}
      deleted={query.excluida === "1"}>
      <div className={styles.calendarLayout}>
        <section className={styles.card} aria-labelledby="calendar-month">
          <div className={styles.monthHeader}>
            <h2 id="calendar-month" className={styles.calendarDateLabel}>
              {civilLabel(selected, { month: "long", year: "numeric" })}
            </h2>
            <nav className={styles.monthControls} aria-label="Navegação do calendário">
              {isCivilDate(prev) && (
                <Link className={styles.calendarButton} href={calendarHref(prev)} aria-label="Mês anterior"
                  prefetch={false} scroll={false}><span aria-hidden="true" className={styles.chevronBack} /></Link>
              )}
              <Link className={styles.calendarButton} href="/calendario" prefetch={false} scroll={false}>Hoje</Link>
              {isCivilDate(next) && (
                <Link className={styles.calendarButton} href={calendarHref(next)} aria-label="Próximo mês"
                  prefetch={false} scroll={false}><span aria-hidden="true" className={styles.chevronForward} /></Link>
              )}
            </nav>
          </div>

          <div className={styles.weekdays} aria-hidden="true">
            {weekdays.map((label) => <span key={label}>{label}</span>)}
          </div>
          <ol className={styles.monthGrid} aria-label={civilLabel(selected, { month: "long", year: "numeric" })}>
            {days.map((day) => {
              if (!isCivilDate(day)) return <li key={day} aria-hidden="true" />;
              const items = entries?.get(day) ?? [];
              const planned = items.filter((item) => item.planned).length;
              const due = items.filter((item) => item.due).length;
              const label = [
                civilLabel(day, { ...fullDate, year: "numeric" }),
                day === today ? "hoje" : null,
                planned ? "Planejamento (" + planned + ")" : null,
                due ? "Prazo (" + due + ")" : null,
              ].filter(Boolean).join(", ");
              return (
                <li key={day}>
                  <Link className={styles.calendarDay} data-outside={day.slice(0, 7) !== month}
                    aria-current={day === selected ? "true" : undefined} data-today={day === today}
                    aria-label={label} href={calendarHref(day)} prefetch={false} scroll={false}>
                    <span className={styles.dayNumber}>{Number(day.slice(8))}</span>
                    <span className={styles.dayMarkers} aria-hidden="true">
                      {planned > 0 && <span className={styles.planningDot} />}
                      {due > 0 && <span className={styles.deadlineDot} />}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <ul className={styles.calendarLegend} aria-label="Legenda">
            <li><span className={styles.planningDot} aria-hidden="true" />Planejamento</li>
            <li><span className={styles.deadlineDot} aria-hidden="true" />Prazo</li>
          </ul>
        </section>

        <section className={styles.card} aria-labelledby="calendar-day">
          <div className={styles.dayHeader}>
            <h2 id="calendar-day" className={styles.calendarDateLabel}>{civilLabel(selected, fullDate)}</h2>
            <div className={styles.dayActions}>
              <Link className={styles.secondary} href={calendarHref(selected, "nova")}
                prefetch={false} scroll={false}>Nova tarefa</Link>
              <Link className={styles.secondary} href={calendarHref(selected, undefined, 1)}
                prefetch={false} scroll={false}>Agendar tarefa existente</Link>
            </div>
          </div>
          {!entries ? (
            <p className={styles.error} role="alert">
              Não foi possível carregar o calendário. <a href={closeHref}>Tentar novamente</a>
            </p>
          ) : selectedEntries?.length ? (
            <ul className={styles.tasks}>
              {selectedEntries.map(({ task, planned, due }) => (
                <TaskRow key={task.id} task={task} today={today} href={calendarHref(selected, task.id)}>
                  <span className={styles.dayTaskMeta}>
                    {planned && (
                      <span className={styles.planningLabel}>
                        Planejamento · {task.starts_at && task.ends_at
                          ? timeInSaoPaulo(task.starts_at) + "–" + timeInSaoPaulo(task.ends_at)
                          : "Dia inteiro"}
                      </span>
                    )}
                    {due && <span className={styles.deadlineLabel}>Prazo</span>}
                  </span>
                </TaskRow>
              ))}
            </ul>
          ) : <p className={styles.empty}>Nenhuma tarefa planejada ou com prazo neste dia.</p>}
        </section>
      </div>
      {schedulePage > 0 && !query.tarefa ? <SchedulePicker session={session} day={selected} page={schedulePage} /> : (
        <TaskEditor key={String(query.tarefa)} session={session} selection={query.tarefa} closeHref={closeHref}
          initialDay={selected} schedule={schedulePage > 0} />
      )}
    </PlannerLayout>
  );
}
