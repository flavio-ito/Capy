import { randomUUID } from "node:crypto";
import Link from "next/link";
import type { getAuthorizedSession } from "@/lib/supabase/server";
import { taskEditorFields, taskIdPattern } from "@/lib/tasks";
import styles from "../life-os.module.css";
import { TaskDialog } from "./task-dialog";
import { TaskForm } from "./task-form";
import { TaskPanel } from "./task-panel";

export async function TaskEditor({ session, selection, closeHref, initialDay, initialTime, schedule = false, inline = false }: {
  session: NonNullable<Awaited<ReturnType<typeof getAuthorizedSession>>>;
  selection: string | string[] | undefined;
  closeHref: string;
  initialDay?: string;
  initialTime?: string;
  schedule?: boolean;
  inline?: boolean;
}) {
  if (typeof selection !== "string") return null;

  if (selection === "nova" && initialDay) {
    return (
      <TaskDialog title="Nova tarefa" hideTitle closeHref={closeHref}>
        <TaskForm initialId={randomUUID()} initialDay={initialDay} initialTime={initialTime} cancelHref={closeHref} />
      </TaskDialog>
    );
  }

  if (!taskIdPattern.test(selection)) return null;
  const { data, error } = await session.supabase.from("tasks").select(taskEditorFields)
    .eq("owner_id", session.user.id).eq("id", selection).maybeSingle();

  const editor = data ? (
    <TaskForm initialId={data.id} task={data} cancelHref={closeHref} initialDay={schedule ? initialDay : undefined}
      schedule={schedule} />
  ) : (
    <div className={styles.stack}>
      <div className={styles.error} role="alert">
        {error ? (
          <>Não foi possível carregar a tarefa.{" "}
            <a href={closeHref + (closeHref.includes("?") ? "&" : "?") + "tarefa=" + selection + (schedule ? "&agendar=1" : "")}>
              Tentar novamente
            </a>
          </>
        ) : "Tarefa indisponível."}
      </div>
      <Link className={styles.secondary} href={closeHref} scroll={false} replace>Fechar</Link>
    </div>
  );
  return inline
    ? <TaskPanel closeHref={closeHref}>{editor}</TaskPanel>
    : <TaskDialog title={schedule ? "Agendar tarefa" : "Editar tarefa"} closeHref={closeHref}>{editor}</TaskDialog>;
}
