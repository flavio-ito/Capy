"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useRef, useState } from "react";
import { timeInSaoPaulo } from "@/lib/planner-dates";
import type { TaskRecord } from "@/lib/tasks";
import { deleteTask, saveTask } from "./actions";
import styles from "../life-os.module.css";

type Feedback = Awaited<ReturnType<typeof saveTask>>;
type Mode = "none" | "all-day" | "block";

function taskFields(task?: TaskRecord, initialDay = "", schedule = false) {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    mode: (schedule || task?.starts_at ? "block" : task?.planned_date || initialDay ? "all-day" : "none") as Mode,
    plannedDate: schedule ? initialDay : task?.planned_date ?? initialDay,
    startTime: task?.starts_at ? timeInSaoPaulo(task.starts_at) : "",
    endTime: task?.ends_at ? timeInSaoPaulo(task.ends_at) : "",
    dueDate: task?.due_date ?? "",
  };
}

type Fields = ReturnType<typeof taskFields>;

export function TaskForm({ initialId, task, initialDay, cancelHref, schedule = false }: {
  initialId: string;
  task?: TaskRecord;
  initialDay?: string;
  cancelHref?: string;
  schedule?: boolean;
}) {
  const [id, setId] = useState(initialId);
  const [version, setVersion] = useState(task?.updated_at);
  const [baseline, setBaseline] = useState(() => taskFields(task, task ? undefined : initialDay));
  const [fields, setFields] = useState(() => taskFields(task, initialDay, schedule));
  const [confirming, setConfirming] = useState(false);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const focusConfirmation = useCallback((heading: HTMLHeadingElement | null) => heading?.focus(), []);
  const router = useRouter();
  const [deleteFeedback, remove, deleting] = useActionState<Awaited<ReturnType<typeof deleteTask>> | null>(
    async () => {
      if (!version || !cancelHref) return null;
      try {
        const result = await deleteTask(id, version);
        if (result.status === "deleted") {
          router.replace(cancelHref + (cancelHref.includes("?") ? "&" : "?") + "excluida=1", { scroll: false });
        }
        return result;
      } catch {
        return { status: "retry", message: "Não foi possível confirmar a exclusão. Tente novamente." };
      }
    },
    null,
  );
  const [feedback, submit, pending] = useActionState<Feedback | null, FormData>(async () => {
    const payload = new FormData();
    payload.set("id", id);
    payload.set("title", fields.title);
    payload.set("description", fields.description);
    if (version) payload.set("version", version);
    if (!version || fields.dueDate !== baseline.dueDate) payload.set("dueDate", fields.dueDate);
    if (!version || fields.mode !== baseline.mode || fields.plannedDate !== baseline.plannedDate ||
      fields.startTime !== baseline.startTime || fields.endTime !== baseline.endTime) {
      payload.set("mode", fields.mode);
      payload.set("plannedDate", fields.plannedDate);
      payload.set("startTime", fields.startTime);
      payload.set("endTime", fields.endTime);
    }

    try {
      const result = await saveTask(payload);
      if (result.status === "saved") {
        if (result.nextId) {
          setId(result.nextId);
          setFields(taskFields(undefined, initialDay));
        } else {
          const saved = taskFields(result.task);
          setVersion(result.task.updated_at);
          setBaseline(saved);
          setFields(saved);
        }
      }
      return result;
    } catch {
      return { status: "retry", message: "Não foi possível confirmar a gravação. Tente novamente." };
    }
  }, null);

  const retry = feedback?.status === "retry";
  const conflict = feedback?.status === "conflict";
  const expired = feedback?.status === "session";
  const locked = pending || retry || conflict || expired || confirming;
  const quick = !cancelHref;
  const button = (
    <button className={styles.primary} disabled={pending || conflict || confirming}>
      {pending ? "Salvando…" : retry || expired ? "Tentar novamente" : version ? "Salvar alterações" : "Salvar tarefa"}
    </button>
  );

  function setField<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  const planningFields = (
    <div className={styles.stack}>
      <label className={styles.field}>
        Descrição (opcional)
        <textarea name="description" value={fields.description} maxLength={4000} rows={3} readOnly={locked}
          onChange={(event) => setField("description", event.target.value)} />
      </label>
      <fieldset className={styles.formSection}>
        <legend>Planejamento</legend>
        <label className={styles.field}>
          Tipo de planejamento
          <select name="mode" value={fields.mode} disabled={locked}
            onChange={(event) => setField("mode", event.target.value as Mode)}>
            <option value="none">Sem planejamento</option>
            <option value="all-day">Com data, sem horário</option>
            <option value="block">Com horário (Agenda)</option>
          </select>
        </label>
        {fields.mode !== "none" && (
          <label className={styles.field}>
            Data de planejamento
            <input type="date" name="plannedDate" value={fields.plannedDate} max="9999-12-31" required readOnly={locked}
              onChange={(event) => setField("plannedDate", event.target.value)} />
          </label>
        )}
        {fields.mode === "block" && (
          <>
            <div className={styles.timeFields}>
              <label className={styles.field}>
                Início
                <input type="time" name="startTime" value={fields.startTime} required readOnly={locked}
                  onChange={(event) => setField("startTime", event.target.value)} />
              </label>
              <label className={styles.field}>
                Fim
                <input type="time" name="endTime" value={fields.endTime} required readOnly={locked}
                  onChange={(event) => setField("endTime", event.target.value)} />
              </label>
            </div>
            <p className={styles.taskMeta}>Horário de São Paulo. O bloco deve começar e terminar no mesmo dia.</p>
          </>
        )}
      </fieldset>
      <label className={styles.field}>
        Prazo (opcional)
        <input type="date" name="dueDate" value={fields.dueDate} max="9999-12-31" readOnly={locked}
          onChange={(event) => setField("dueDate", event.target.value)} />
      </label>
    </div>
  );

  const changed = (Object.keys(fields) as (keyof Fields)[]).some((key) => fields[key] !== baseline[key]);

  return <>
    <form action={submit} className={styles.stack} aria-busy={pending}>
      <div className={styles.formRow}>
        <label className={styles.field}>
          Título
          <input name="title" value={fields.title} onChange={(event) => setField("title", event.target.value)}
            required maxLength={200} readOnly={locked} />
        </label>
        {quick && button}
      </div>
      {quick ? (
        <details className={styles.formDetails}>
          <summary>Descrição, planejamento e prazo</summary>
          {planningFields}
        </details>
      ) : planningFields}
      {!pending && feedback && (
        <p className={feedback.status === "saved" ? styles.success : styles.error}
          role={feedback.status === "saved" ? "status" : "alert"}>
          {feedback.message} {expired && <a href="/login" target="_blank" rel="noopener noreferrer">Abrir login em outra aba</a>}
          {conflict && <button type="button" className={styles.feedbackAction}
            onClick={() => window.location.reload()}>Carregar versão atual</button>}
        </p>
      )}
      {cancelHref && (
        <div className={styles.formActions}>
          <Link className={styles.secondary} href={cancelHref} scroll={false} replace>
            {feedback?.status === "saved" && !changed ? "Fechar" : "Cancelar"}
          </Link>
          {button}
        </div>
      )}
    </form>
    {task && (
      <div className={styles.deleteTask}>
        {confirming ? (
          <form action={remove} className={styles.stack} aria-busy={deleting}>
            <h3 tabIndex={-1} ref={focusConfirmation}>Excluir tarefa?</h3>
            <p>A tarefa será removida de Tarefas, Agenda e Calendário.</p>
            {deleteFeedback && deleteFeedback.status !== "deleted" && (
              <p className={styles.error} role="alert">
                {deleteFeedback.message}{" "}
                {deleteFeedback.status === "session" && (
                  <a href="/login" target="_blank" rel="noopener noreferrer">Abrir login em outra aba</a>
                )}
                {deleteFeedback.status === "conflict" && (
                  <button type="button" className={styles.feedbackAction}
                    onClick={() => window.location.reload()}>Carregar versão atual</button>
                )}
              </p>
            )}
            <div className={styles.formActions}>
              <button type="button" className={styles.secondary} disabled={deleting}
                onClick={() => {
                  setConfirming(false);
                  window.requestAnimationFrame(() => deleteButton.current?.focus());
                }}>Manter tarefa</button>
              <button className={styles.danger}
                disabled={deleting || deleteFeedback?.status === "conflict" || deleteFeedback?.status === "deleted"}>
                {deleting ? "Excluindo…" : deleteFeedback?.status === "retry" ? "Tentar excluir novamente" : "Confirmar exclusão"}
              </button>
            </div>
          </form>
        ) : (
          <button type="button" ref={deleteButton} className={styles.danger} disabled={locked}
            onClick={() => setConfirming(true)}>Excluir tarefa</button>
        )}
      </div>
    )}
  </>;
}
