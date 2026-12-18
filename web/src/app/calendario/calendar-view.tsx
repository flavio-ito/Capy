"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { civilLabel, isCivilDate, timeInSaoPaulo } from "@/lib/planner-dates";
import { comparePlannedTasks } from "@/lib/tasks";
import { TaskRow } from "../tarefas/task-row";
import { adjacentMonth, calendarHref, monthGrid, type DayEntry } from "./calendar-data";
import styles from "../life-os.module.css";

const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const fullDate = { weekday: "long", day: "numeric", month: "long" } as const;

function compareEntries(left: DayEntry, right: DayEntry) {
  const byPlanning = Number(right.planned) - Number(left.planned);
  if (byPlanning) return byPlanning;
  return left.planned
    ? comparePlannedTasks(left.task, right.task)
    : left.task.title.localeCompare(right.task.title, "pt-BR");
}

export function CalendarView({ today, initialDay, entries }: {
  today: string;
  initialDay: string;
  entries: Map<string, DayEntry[]> | null;
}) {
  const params = useSearchParams();
  const day = params.get("dia") ?? today;
  const month = initialDay.slice(0, 7);
  const selected = isCivilDate(day) && day.slice(0, 7) === month ? day : initialDay;
  const days = monthGrid(month);
  const selectedEntries = entries?.get(selected)?.slice().sort(compareEntries);
  const prev = adjacentMonth(month, -1);
  const next = adjacentMonth(month, 1);
  const closeHref = calendarHref(selected);

  return (
      <div className={styles.calendarLayout}>
        <section className={styles.card} aria-labelledby="calendar-month">
          <div className={styles.monthHeader}>
            <h2 id="calendar-month" className={styles.calendarDateLabel}>
              {civilLabel(selected, { month: "long", year: "numeric" })}
            </h2>
            <nav className={styles.monthControls} aria-label="Navegação do calendário">
              {isCivilDate(prev) && (
                <Link className={styles.calendarButton} href={calendarHref(prev)} aria-label="Mês anterior"
                  prefetch={true} scroll={false}><span aria-hidden="true" className={styles.chevronBack} /></Link>
              )}
              <Link className={styles.calendarButton} href="/calendario" prefetch={false} scroll={false}>Hoje</Link>
              {isCivilDate(next) && (
                <Link className={styles.calendarButton} href={calendarHref(next)} aria-label="Próximo mês"
                  prefetch={true} scroll={false}><span aria-hidden="true" className={styles.chevronForward} /></Link>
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
                    aria-label={label} href={calendarHref(day)} prefetch={false} scroll={false}
                    onNavigate={(event) => {
                      if (!entries || day.slice(0, 7) !== month || params.has("tarefa") || params.has("agendar")) return;
                      event.preventDefault();
                      if (day !== selected) window.history.pushState(null, "", calendarHref(day));
                    }}>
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
                prefetch={true} scroll={false}>Nova tarefa</Link>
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
  );
}
