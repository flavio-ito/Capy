import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { civilLabel, timeInSaoPaulo, todayInSaoPaulo } from "@/lib/planner-dates";
import { getAuthorizedSession } from "@/lib/supabase/server";
import { taskGroup, taskIdPattern, taskScheduleFields } from "@/lib/tasks";
import { LogoutForm } from "./logout-form";
import { TaskEditor } from "./task-editor";
import { TaskForm } from "./task-form";
import { TaskRow } from "./task-row";
import { PlannerLayout } from "../planner-layout";
import styles from "../life-os.module.css";

export const metadata: Metadata = { title: "Tarefas" };
const pageSize = 50;
const shortDate = { day: "numeric", month: "short", year: "numeric" } as const;
const filters = [
  { value: "todas", label: "Todas" },
  { value: "hoje", label: "Hoje" },
  { value: "proximas", label: "Próximas" },
] as const;
const groups = [
  { value: "overdue", label: "Atrasadas" },
  { value: "pending", label: "Pendentes" },
  { value: "done", label: "Concluídas" },
] as const;
type Filter = (typeof filters)[number]["value"];

function tasksHref(filter: Filter, page = 1, task?: string, deleted = false) {
  const query = new URLSearchParams();
  if (filter !== "todas") query.set("filtro", filter);
  if (page > 1) query.set("pagina", String(page));
  if (task) query.set("tarefa", task);
  if (deleted) query.set("excluida", "1");
  return query.size ? "/tarefas?" + query : "/tarefas";
}

export default async function TasksPage({ searchParams }: {
  searchParams: Promise<{ filtro?: string | string[]; pagina?: string | string[]; tarefa?: string | string[]; excluida?: string }>;
}) {
  const session = await getAuthorizedSession();
  if (!session) redirect("/login");

  const query = await searchParams;
  const filter = filters.find(({ value }) => value === query.filtro)?.value ?? "todas";
  const requested = typeof query.pagina === "string" ? Number(query.pagina) : 1;
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 1_000_000 ? requested : 1;
  const selected = typeof query.tarefa === "string" && taskIdPattern.test(query.tarefa) ? query.tarefa : undefined;
  const deleted = query.excluida === "1";
  const today = todayInSaoPaulo();
  const offset = (page - 1) * pageSize;
  let read = session.supabase.from("tasks").select(taskScheduleFields).eq("owner_id", session.user.id);
  if (filter === "hoje") read = read.or("planned_date.eq." + today + ",due_date.eq." + today);
  if (filter === "proximas") {
    read = read.is("completed_at", null).or("planned_date.gt." + today + ",due_date.gt." + today);
  }
  const { data, error } = await read
    .order("completed_at", { ascending: true, nullsFirst: true })
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + pageSize);

  if (!error && !data?.length && page > 1 && !selected) redirect(tasksHref(filter, 1, undefined, deleted));

  const closeHref = tasksHref(filter, page);
  const tasks = data?.slice(0, pageSize) ?? [];

  return (
    <PlannerLayout current="/tarefas" title="Tarefas" today={today} scope={closeHref} deleted={deleted} account={<LogoutForm />}>
      <section className={styles.card + " " + styles.stack} aria-labelledby="new-task">
        <h2 id="new-task">Nova tarefa</h2>
        <TaskForm initialId={randomUUID()} />
      </section>
      <div className={styles.tasksLayout} data-details={Boolean(selected)}>
        <section className={styles.card} aria-labelledby="task-list">
          <h2 id="task-list">Lista de tarefas</h2>
          <nav className={styles.filters} aria-label="Filtros de tarefas">
            {filters.map(({ value, label }) => (
              <Link key={value} href={tasksHref(value)} aria-current={value === filter ? "true" : undefined}
                prefetch={false} scroll={false}>{label}</Link>
            ))}
          </nav>
          {error ? (
            <p className={styles.error} role="alert">
              Não foi possível carregar as tarefas. <a href={closeHref}>Tentar novamente</a>
            </p>
          ) : tasks.length > 0 ? (
            groups.map(({ value, label }) => {
              const items = tasks.filter((task) => taskGroup(task, today) === value);
              if (items.length === 0) return null;
              return (
                <section key={value} className={styles.taskGroup} aria-labelledby={"tasks-" + value}>
                  <h3 id={"tasks-" + value}>{label}</h3>
                  <ul className={styles.tasks}>
                    {items.map((task) => (
                      <TaskRow key={task.id} task={task} today={today} href={tasksHref(filter, page, task.id)}
                        selected={selected === task.id}>
                        <span className={styles.taskMeta}>
                          {!task.planned_date && !task.due_date && "Sem data"}
                          {task.planned_date && (
                            <>Planejamento: {civilLabel(task.planned_date, shortDate)}
                              {task.starts_at && task.ends_at
                                ? " · " + timeInSaoPaulo(task.starts_at) + "–" + timeInSaoPaulo(task.ends_at)
                                : " · Dia inteiro"}</>
                          )}
                          {task.due_date && (task.planned_date ? " · " : "") + "Prazo: " + civilLabel(task.due_date, shortDate)}
                        </span>
                      </TaskRow>
                    ))}
                  </ul>
                </section>
              );
            })
          ) : (
            <p className={styles.empty}>{filter === "todas"
              ? "Nenhuma tarefa ainda. Adicione sua primeira tarefa acima."
              : "Nenhum resultado neste filtro."}</p>
          )}
          {!error && (page > 1 || (data?.length ?? 0) > pageSize) && (
            <nav className={styles.pagination} aria-label="Páginas de tarefas">
              {page > 1 && <Link href={tasksHref(filter, page - 1)} prefetch={false}>Página anterior</Link>}
              {(data?.length ?? 0) > pageSize && <Link href={tasksHref(filter, page + 1)} prefetch={false}>Próxima página</Link>}
            </nav>
          )}
        </section>
        <TaskEditor key={selected} session={session} selection={selected} closeHref={closeHref} inline />
      </div>
    </PlannerLayout>
  );
}
