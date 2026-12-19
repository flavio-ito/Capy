"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useRef, useState } from "react";
import { timeInSaoPaulo } from "@/lib/planner-dates";
import type { TaskRecord } from "@/lib/tasks";
import { deleteTask, saveTask } from "./actions";
import styles from "../life-os.module.css";

type Feedback = Awaited<ReturnType<typeof saveTask>>;
type ActivityType = "event" | "task";

function taskFields(task?: TaskRecord, initialDay = "", schedule = false, initialTime = "") {
  const type: ActivityType = schedule || task?.starts_at || initialTime ? "event" : "task";
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    type,
    plannedDate: schedule ? initialDay : task?.planned_date ?? initialDay,
    startTime: task?.starts_at ? timeInSaoPaulo(task.starts_at) : initialTime,
    endTime: task?.ends_at ? timeInSaoPaulo(task.ends_at) : "",
    dueDate: task?.due_date ?? "",
  };
}

type Fields = ReturnType<typeof taskFields>;

export function TaskForm({ initialId, task, initialDay, cancelHref, schedule = false, initialTime = "" }: {
  initialId: string;
  task?: TaskRecord;
  initialDay?: string;
  cancelHref?: string;
  schedule?: boolean;
  initialTime?: string;
}) {
  const [id, setId] = useState(initialId);
  const [version, setVersion] = useState(task?.updated_at);
  const [baseline, setBaseline] = useState(() => taskFields(task, task ? undefined : initialDay, false, initialTime));
  const [fields, setFields] = useState(() => taskFields(task, initialDay, schedule, initialTime));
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
    if (!version || fields.type !== baseline.type || fields.plannedDate !== baseline.plannedDate ||
      fields.startTime !== baseline.startTime || fields.endTime !== baseline.endTime) {
      payload.set("mode", fields.type === "event" ? "block" : fields.plannedDate ? "all-day" : "none");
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
  const isEvent = fields.type === "event";

  function setField<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  const changed = (Object.keys(fields) as (keyof Fields)[]).some((key) => fields[key] !== baseline[key]);

  return <>
    <form action={submit} className={styles.activityForm} aria-busy={pending}>
      <label className={styles.field + " " + styles.activityTitle}>
        <input name="title" value={fields.title} onChange={(event) => setField("title", event.target.value)}
          placeholder="Adicionar título" required maxLength={200} readOnly={locked} />
      </label>

      <fieldset className={styles.activityType} aria-label="Tipo de atividade" disabled={locked}>
        <label>
          <input type="radio" name="activityType" value="event" checked={isEvent}
            onChange={() => setField("type", "event")} />
          <span>Evento</span>
        </label>
        <label>
          <input type="radio" name="activityType" value="task" checked={!isEvent}
            onChange={() => setField("type", "task")} />
          <span>Tarefa</span>
        </label>
      </fieldset>

      <div className={styles.stack}>
        <div className={styles.activityDates} data-event={isEvent}>
          <label className={styles.field}>
            {isEvent ? "Data do evento" : "Data planejada (opcional)"}
            <input type="date" name="plannedDate" value={fields.plannedDate} max="9999-12-31"
              required={isEvent} readOnly={locked} onChange={(event) => setField("plannedDate", event.target.value)} />
          </label>
          {isEvent && (
            <>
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
            </>
          )}
        </div>
        {isEvent && (
          <p className={styles.taskMeta}>Horário de São Paulo. O evento deve começar e terminar no mesmo dia.</p>
        )}
      </div>

      <label className={styles.field}>
        <textarea name="description" value={fields.description} maxLength={4000} rows={1}
          placeholder="Descrição (opcional)" readOnly={locked}
          onFocus={(event) => { event.currentTarget.rows = 3; }}
          onBlur={(event) => { if (!fields.description) event.currentTarget.rows = 1; }}
          onChange={(event) => setField("description", event.target.value)} />
      </label>
      <label className={styles.field}>
        Prazo (opcional)
        <input type="date" name="dueDate" value={fields.dueDate} max="9999-12-31" readOnly={locked}
          onChange={(event) => setField("dueDate", event.target.value)} />
      </label>
      {!pending && feedback && (
        <p className={feedback.status === "saved" ? styles.success : styles.error}
          role={feedback.status === "saved" ? "status" : "alert"}>
          {feedback.message} {expired && <a href="/login" target="_blank" rel="noopener noreferrer">Abrir login em outra aba</a>}
          {conflict && <button type="button" className={styles.feedbackAction}
            onClick={() => window.location.reload()}>Carregar versão atual</button>}
        </p>
      )}
      <div className={styles.formActions}>
        {cancelHref && (
          <Link className={styles.secondary} href={cancelHref} scroll={false} replace>
            {feedback?.status === "saved" && !changed ? "Fechar" : "Cancelar"}
          </Link>
        )}
        <button className={styles.primary} disabled={pending || conflict || confirming}>
          {pending ? "Salvando…" : retry || expired ? "Tentar novamente" : version ? "Salvar alterações" : "Salvar"}
        </button>
      </div>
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
