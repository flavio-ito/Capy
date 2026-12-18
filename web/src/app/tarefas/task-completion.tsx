"use client";

import { createContext, useContext, useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { setTaskCompletion } from "./actions";
import styles from "../life-os.module.css";

type Change = Parameters<typeof setTaskCompletion>;
type Feedback = {
  message: string;
  status: Awaited<ReturnType<typeof setTaskCompletion>>["status"];
  next?: Change;
  scope: string;
};

const CompletionContext = createContext<{
  pendingId: string | null;
  optimistic: { id: string; completed: boolean } | null;
  change: (...input: Change) => void;
} | null>(null);

export function TaskCompletionProvider({ children, scope }: { children: ReactNode; scope: string }) {
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic<{ id: string; completed: boolean } | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const busy = useRef(false);
  const origin = useRef<HTMLButtonElement | null>(null);
  const feedbackAction = useRef<HTMLButtonElement>(null);
  const visible = feedback?.scope === scope ? feedback : null;
  const next = visible?.next;
  const router = useRouter();

  useEffect(() => {
    if (pending || !origin.current) return;
    const trigger = origin.current;
    origin.current = null;
    if (trigger.isConnected || document.activeElement !== document.body) return;
    const id = trigger.dataset.taskId;
    const successor = id && document.querySelector<HTMLButtonElement>(`button[data-task-id="${id}"]`);
    (successor || feedbackAction.current)?.focus();
  }, [pending]);

  function change(...input: Change) {
    if (busy.current) return;
    busy.current = true;
    const [id] = input;
    const focused = document.activeElement;
    if (focused instanceof HTMLButtonElement && focused.dataset.taskId === id) origin.current = focused;
    setPendingId(id);
    setFeedback(null);
    startTransition(async () => {
      setOptimistic({ id, completed: input[1] });
      try {
        const result = await setTaskCompletion(...input);
        if (result.status !== "saved") {
          setFeedback({
            ...result,
            scope,
            next: result.status === "retry" || result.status === "session" ? input : undefined,
          });
          return;
        }
        setFeedback(result.task.completed_at
          ? { scope, status: "saved", message: "Tarefa concluída.", next: [id, false, result.task.updated_at] }
          : { scope, status: "saved", message: "Tarefa reaberta." });
      } catch {
        setFeedback({ scope, status: "retry", message: "Não foi possível atualizar a tarefa.", next: input });
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <CompletionContext.Provider value={{ change, pendingId: pending ? pendingId : null, optimistic }}>
      <div className={styles.completionFeedback} aria-live="polite">
        {pending ? <p className={styles.success}>Atualizando tarefa…</p> : visible && (
          <div className={visible.status === "saved" ? styles.success : styles.error}>
            <span>{visible.message}</span>
            {next && (
              <button type="button" ref={feedbackAction} className={styles.feedbackAction} onClick={() => change(...next)}>
                {visible.status === "saved" ? "Desfazer" : "Tentar novamente"}
              </button>
            )}
            {visible.status === "session" && (
              <a href="/login" target="_blank" rel="noopener noreferrer">Abrir login em outra aba</a>
            )}
            {visible.status === "conflict" && (
              <button type="button" className={styles.feedbackAction} onClick={() => {
                setFeedback(null);
                router.refresh();
              }}>Atualizar lista</button>
            )}
          </div>
        )}
      </div>
      {children}
    </CompletionContext.Provider>
  );
}

export function CompletionButton({ id, title, completed, version }: {
  id: string; title: string; completed: boolean; version: string;
}) {
  const context = useContext(CompletionContext);
  if (!context) throw new Error("Controle de conclusão fora do planner.");
  const { change, pendingId, optimistic } = context;
  const checked = optimistic?.id === id ? optimistic.completed : completed;
  return (
    <button type="button" className={styles.check} role="checkbox" aria-checked={checked}
      aria-disabled={pendingId !== null || undefined} aria-label={title}
      data-task-id={id} data-saving={pendingId === id}
      onClick={() => { if (pendingId === null) change(id, !checked, version); }}>
      <span aria-hidden="true" />
    </button>
  );
}

export function useOptimisticCompletion() {
  return useContext(CompletionContext)?.optimistic ?? null;
}

export function CompletionTitle({ id, completed, children }: {
  id: string; completed: boolean; children: ReactNode;
}) {
  const context = useContext(CompletionContext);
  const checked = context?.optimistic?.id === id ? context.optimistic.completed : completed;
  return <span className={styles.taskTitle} data-completed={checked}>{children}</span>;
}
