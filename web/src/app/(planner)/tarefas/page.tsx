import { Suspense } from "react";
import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { todayInSaoPaulo } from "@/lib/planner-dates";
import { getAuthorizedSession } from "@/lib/supabase/server";
import { taskIdPattern, taskScheduleFields } from "@/lib/tasks";
import { LogoutForm } from "@/app/tarefas/logout-form";
import { TaskEditor } from "@/app/tarefas/task-editor";
import { TaskForm } from "@/app/tarefas/task-form";
import { TaskGroups } from "@/app/tarefas/task-groups";
import { PlannerLayout } from "@/app/planner-layout";
import styles from "@/app/life-os.module.css";

export const metadata: Metadata = { title: "Tarefas" };
const pageSize = 50;
const filters = [
  { value: "todas", label: "Todas" },
  { value: "hoje", label: "Hoje" },
  { value: "proximas", label: "Próximas" },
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
  let read = session.supabase.from("tasks").select(taskScheduleFields)
    .eq("owner_id", session.user.id).is("starts_at", null);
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
                prefetch={true} scroll={false}>{label}</Link>
            ))}
          </nav>
          {error ? (
            <p className={styles.error} role="alert">
              Não foi possível carregar as tarefas. <a href={closeHref}>Tentar novamente</a>
            </p>
          ) : tasks.length > 0 ? (
            <TaskGroups tasks={tasks} today={today} hrefPrefix={closeHref + (closeHref.includes("?") ? "&" : "?") + "tarefa="}
              selected={selected} />
          ) : (
            <p className={styles.empty}>{filter === "todas"
              ? "Nenhuma tarefa ainda. Adicione sua primeira tarefa acima."
              : "Nenhum resultado neste filtro."}</p>
          )}
          {!error && (page > 1 || (data?.length ?? 0) > pageSize) && (
            <nav className={styles.pagination} aria-label="Páginas de tarefas">
              {page > 1 && <Link href={tasksHref(filter, page - 1)} prefetch={true}>Página anterior</Link>}
              {(data?.length ?? 0) > pageSize && <Link href={tasksHref(filter, page + 1)} prefetch={true}>Próxima página</Link>}
            </nav>
          )}
        </section>
        <Suspense fallback={<p role="status">Carregando editor…</p>}>
          <TaskEditor key={selected} session={session} selection={selected} closeHref={closeHref} inline />
        </Suspense>
      </div>
    </PlannerLayout>
  );
}
