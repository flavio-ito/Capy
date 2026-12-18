"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { civilDay, civilKey, civilLabel, civilWeek, isCivilDate, timeInSaoPaulo } from "@/lib/planner-dates";
import { comparePlannedTasks } from "@/lib/tasks";
import { CompletionButton } from "../tarefas/task-completion";
import { TaskLink } from "../tarefas/task-link";
import { calendarHref, type DayEntry } from "./calendar-data";
import shared from "../life-os.module.css";
import styles from "./calendar-view.module.css";

export function CalendarView({ today, initialDay, entries }: {
  today: string; initialDay: string; entries: Map<string, DayEntry[]> | null;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [clock, setClock] = useState<{ day: string; minutes: number } | null>(null);
  useEffect(() => {
    const update = () => {
      const now = new Date();
      const time = timeInSaoPaulo(now.toISOString());
      setClock({ day: civilKey(new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(now) + "T00:00:00Z")), minutes: Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) });
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const view = ["dia", "semana", "mes", "ano"].includes(params.get("visao") ?? "") ? params.get("visao")! : "semana";
  const selectedDay = isCivilDate(params.get("dia")) ? params.get("dia")! : initialDay;
  const year = Number(selectedDay.slice(0, 4));
  const yearMonths = view === "ano" ? Array.from({ length: 12 }, (_, monthIndex) => {
    const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1));
    const offset = firstOfMonth.getUTCDay();
    const count = Math.ceil((offset + new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()) / 7) * 7;
    return { label: civilLabel(civilKey(firstOfMonth), { month: "long" }), dates: Array.from({ length: count }, (_, index) => {
      const date = new Date(Date.UTC(year, monthIndex, 1 - offset + index));
      return civilKey(date);
    }) };
  }) : null;
  const days = view === "dia" ? [selectedDay] : view === "ano"
    ? []
    : view === "mes" ? Array.from({ length: new Date(Date.UTC(Number(selectedDay.slice(0, 4)), Number(selectedDay.slice(5, 7)), 0)).getUTCDate() }, (_, i) => selectedDay.slice(0, 8) + String(i + 1).padStart(2, "0"))
    : civilWeek(selectedDay).filter(isCivilDate);
  const first = days[0];
  const last = days[days.length - 1];
  const movePeriod = (offset: number) => {
    const d = civilDay(selectedDay);
    if (view === "ano") d.setUTCFullYear(d.getUTCFullYear() + offset);
    else if (view === "mes") d.setUTCMonth(d.getUTCMonth() + offset);
    else if (view === "dia") d.setUTCDate(d.getUTCDate() + offset);
    else d.setUTCDate(d.getUTCDate() + offset * 7);
    return civilKey(d);
  };
  const range = view === "ano" ? String(year) : view === "mes" ? civilLabel(selectedDay, { month: "long", year: "numeric" }) : view === "dia" ? civilLabel(selectedDay, { day: "numeric", month: "long", year: "numeric" }) : civilLabel(first, first.slice(0, 7) === last.slice(0, 7) ? { day: "numeric" } : { day: "numeric", month: "short" }) + " – " + civilLabel(last, { day: "numeric", month: "long", year: "numeric" });
  const periodHref = (offset: number) => {
    const query = new URLSearchParams(params.toString());
    query.set("dia", movePeriod(offset));
    return "/calendario?" + query.toString();
  };
  function chooseView(value: string) {
    const query = new URLSearchParams(params.toString());
    query.set("visao", value);
    setMenuOpen(false);
    router.push("/calendario?" + query.toString(), { scroll: false });
  }
  return (
    <section className={styles.calendar} aria-labelledby="calendar-week">
      <header className={styles.toolbar}>
        <nav className={styles.navigation} aria-label="Navegação do calendário">
          {isCivilDate(movePeriod(-1)) && <Link className={shared.calendarButton} href={periodHref(-1)} aria-label="Período anterior" scroll={false}><span aria-hidden="true" className={shared.chevronBack} /></Link>}
          <h2 id="calendar-week" className={styles.range}>{range}</h2>
          {isCivilDate(movePeriod(1)) && <Link className={shared.calendarButton} href={periodHref(1)} aria-label="Próximo período" scroll={false}><span aria-hidden="true" className={shared.chevronForward} /></Link>}
        </nav>
        <div className={styles.controls}>
          <div className={styles.viewPicker}>
            <button type="button" className={styles.viewLabel} aria-expanded={menuOpen} aria-haspopup="listbox" onClick={() => setMenuOpen(!menuOpen)}>{({ dia: "Dia", semana: "Semana", mes: "Mês", ano: "Ano" } as Record<string, string>)[view]}</button>
            {menuOpen && <div className={styles.viewMenu} role="listbox" aria-label="Visualização do calendário">{[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"], ["ano", "Ano"]].map(([key, label]) => <button type="button" role="option" aria-selected={view === key} key={key} onClick={() => chooseView(key)}>{label}</button>)}</div>}
          </div>
        </div>
      </header>
      {!entries ? <p className={shared.error} role="alert">Não foi possível carregar o calendário. <a href={calendarHref(initialDay)}>Tentar novamente</a></p> : view === "ano" ? (
        <div className={styles.yearGrid} aria-label={"Calendário do ano " + year}>
          {yearMonths?.map((month, monthIndex) => (
            <section className={styles.month} key={monthIndex} aria-label={month.label}>
              <h3>{month.label}</h3>
              <div className={styles.monthWeekdays}>{["D", "S", "T", "Q", "Q", "S", "S"].map((label, i) => <span key={i}>{label}</span>)}</div>
              <div className={styles.monthDays}>
                {month.dates.map((date) => (
                  <Link key={date} href={calendarHref(date) + "&visao=ano"} scroll={false}
                    aria-label={civilLabel(date, { day: "numeric", month: "long", year: "numeric" })}
                    aria-current={date === today ? "date" : undefined}
                    data-outside={date.slice(5, 7) !== String(monthIndex + 1).padStart(2, "0")}
                    data-today={date === today} data-has-items={Boolean(entries.get(date)?.length)}>
                    {Number(date.slice(8))}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : view === "dia" ? (
        <DayTimeline day={selectedDay} now={clock?.day === selectedDay ? clock.minutes : null}
          entries={entries.get(selectedDay) ?? []} />
      ) : (
        <div className={styles.viewport} tabIndex={0} role="region" aria-label="Agenda do calendário">
          <ol className={styles.week}>
            {days.map((day) => {
              const items = entries.get(day)?.slice().sort((a, b) => Number(b.planned) - Number(a.planned) || comparePlannedTasks(a.task, b.task)) ?? [];
              return (
                <li key={day} className={styles.day} data-today={day === today}>
                  <h3 className={styles.dayHeading}>
                    <span>{civilLabel(day, { weekday: "short" }).replace(".", "")}</span>
                    <time dateTime={day} aria-current={day === today ? "date" : undefined} aria-label={civilLabel(day, { weekday: "long", day: "numeric", month: "long" })}>{Number(day.slice(8))}</time>
                  </h3>
                  <ul className={styles.items}>
                    {items.map(({ task, planned, due }) => (
                      <li key={task.id} className={styles.item} data-kind={planned && task.starts_at ? "event" : due ? "deadline" : "task"}>
                        <CompletionButton id={task.id} title={task.title} completed={Boolean(task.completed_at)} version={task.updated_at} />
                        <TaskLink id={task.id} href={calendarHref(day, task.id)} title={task.title} completed={Boolean(task.completed_at)}>
                          {planned && task.starts_at && <span className={styles.meta}>{timeInSaoPaulo(task.starts_at)}{task.ends_at ? " – " + timeInSaoPaulo(task.ends_at) : ""}</span>}
                          {due && <span className={styles.meta}>Prazo</span>}
                        </TaskLink>
                      </li>
                    ))}
                  </ul>
                  {!items.length && <p className={styles.empty}>Nenhum agendamento</p>}
                  <div className={styles.dayActions}>
                    <Link href={calendarHref(day, "nova")} scroll={false} aria-label={"Adicionar tarefa em " + civilLabel(day, { day: "numeric", month: "long" })}>+ Adicionar</Link>
                    <Link href={calendarHref(day, undefined, 1)} prefetch={false} scroll={false} aria-label={"Agendar tarefa existente em " + civilLabel(day, { day: "numeric", month: "long" })}>Agendar existente</Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}

function DayTimeline({ day, now, entries }: { day: string; now: number | null; entries: DayEntry[] }) {
  const scheduled = entries.filter(({ planned, task }) => planned && task.starts_at)
    .slice().sort((a, b) => Date.parse(a.task.starts_at!) - Date.parse(b.task.starts_at!));
  const unscheduled = entries.filter(({ planned, task }) => planned && !task.starts_at || !planned);
  return (
    <div className={styles.dayTimeline} aria-label={"Agenda de " + civilLabel(day, { day: "numeric", month: "long", year: "numeric" })}>
      <div className={styles.timelineScroll}>
        <div className={styles.timelineGrid}>
          {Array.from({ length: 24 }, (_, hour) => <div className={styles.hourRow} key={hour}><span>{new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: true, timeZone: "UTC" }).format(new Date(Date.UTC(2020, 0, 1, hour)))}</span><i /></div>)}
          {scheduled.map(({ task }) => {
            const start = timeInSaoPaulo(task.starts_at!);
            const end = task.ends_at ? timeInSaoPaulo(task.ends_at) : null;
            const startMinute = Number(start.slice(0, 2)) * 60 + Number(start.slice(3, 5));
            let duration = end ? Number(end.slice(0, 2)) * 60 + Number(end.slice(3, 5)) - startMinute : 60;
            if (duration <= 0) duration += 1440;
            const top = `calc(${startMinute / 60} * var(--hour-height))`;
            const height = `max(34px, calc(${Math.min(duration, 1440 - startMinute) / 60} * var(--hour-height)))`;
            return <article key={task.id} className={styles.timelineEvent} style={{ top, height }}><CompletionButton id={task.id} title={task.title} completed={Boolean(task.completed_at)} version={task.updated_at} /><TaskLink id={task.id} href={calendarHref(day, task.id)} title={task.title} completed={Boolean(task.completed_at)}><span className={styles.meta}>{start}{end ? ` – ${end}` : ""}</span></TaskLink></article>;
          })}
          {now !== null && now >= 0 && now < 1440 && <div className={styles.currentTime} style={{ top: `calc(${now / 60} * var(--hour-height))` }} aria-label="Horário atual"><span>{String(Math.floor(now / 60)).padStart(2, "0")}:{String(now % 60).padStart(2, "0")}</span></div>}
        </div>
      </div>
      {(unscheduled.length > 0 || true) && <section className={styles.untimed}><h3>Dia inteiro e sem horário</h3><ul className={styles.items}>{unscheduled.map(({ task, due }) => <li key={task.id} className={styles.item}><CompletionButton id={task.id} title={task.title} completed={Boolean(task.completed_at)} version={task.updated_at} /><TaskLink id={task.id} href={calendarHref(day, task.id)} title={task.title} completed={Boolean(task.completed_at)}>{due && <span className={styles.meta}>Prazo</span>}</TaskLink></li>)}</ul><div className={styles.dayActions}><Link href={calendarHref(day, "nova")} scroll={false}>+ Adicionar</Link><Link href={calendarHref(day, undefined, 1)} scroll={false}>Agendar existente</Link></div></section>}
    </div>
  );
}
