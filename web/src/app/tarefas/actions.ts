"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { isCivilDate, resolveSaoPauloTime } from "@/lib/planner-dates";
import { getAuthorizedSession } from "@/lib/supabase/server";
import { taskEditorFields, taskIdPattern, taskScheduleFields, type TaskRecord, type ScheduledTask } from "@/lib/tasks";

type WriteError = { status: "validation" | "retry" | "session" | "conflict"; message: string };

type Feedback =
  | { status: "saved"; message: string; task: TaskRecord; nextId?: string }
  | WriteError;

type Planning = Pick<TaskRecord, "planned_date" | "starts_at" | "ends_at">;
type Changes = Partial<Omit<TaskRecord, "id" | "updated_at">>;
const noPlanning: Planning = { planned_date: null, starts_at: null, ends_at: null };

function revalidateTaskPages() {
  revalidatePath("/tarefas");
  revalidatePath("/calendario");
  revalidatePath("/dashboard");
}

function readPlanning(formData: FormData): Planning | string {
  const mode = formData.get("mode");
  if (mode === "none") return noPlanning;
  const day = formData.get("plannedDate");
  if (!isCivilDate(day)) return "Informe uma data de planejamento válida.";
  if (mode === "all-day") return { ...noPlanning, planned_date: day };
  if (mode !== "block") return "Escolha um tipo de planejamento válido.";

  const start = resolveSaoPauloTime(day, formData.get("startTime"));
  const end = resolveSaoPauloTime(day, formData.get("endTime"));
  if (!start || !end) return "Informe horários válidos no dia planejado, no fuso de São Paulo.";
  if (Date.parse(end) <= Date.parse(start)) return "O horário de fim deve ser posterior ao de início, no mesmo dia.";

  return { planned_date: day, starts_at: start, ends_at: end };
}

function matchesChanges(task: TaskRecord, changes: Changes) {
  return (Object.keys(changes) as (keyof Changes)[]).every((field) => {
    const value = changes[field];
    const stored = task[field];
    if ((field === "starts_at" || field === "ends_at") && value && stored) {
      return Date.parse(value) === Date.parse(stored);
    }
    return value === stored;
  });
}

function validVersion(version: unknown): version is string {
  return typeof version === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(version) &&
    Number.isFinite(Date.parse(version));
}

function saveFailure(error: { code: string }, status: number): WriteError {
  const code = /^(?:[0-9A-Z]{5}|PGRST\d{3})$/.test(error.code) ? error.code : undefined;
  console.warn("[Life OS] Falha ao gravar tarefa", { status, code });

  if (code === "23514") return { status: "validation", message: "Confira o título, a data e os horários da tarefa." };
  let message = "Não foi possível confirmar a gravação. Tente novamente.";
  if (code === "42501") {
    message = "O Supabase recusou a gravação. Confira se a conta está autorizada no banco.";
  }
  if (code === "42P01" || code === "PGRST205" || code === "PGRST204") {
    message = "A estrutura de tarefas está indisponível. Confira a migração no projeto Supabase configurado.";
  }
  return { status: "retry", message };
}

export async function saveTask(formData: FormData): Promise<Feedback> {
  const session = await getAuthorizedSession();
  if (!session) return { status: "session", message: "Entre novamente para salvar a tarefa." };

  const id = formData.get("id");
  const version = formData.get("version");
  const editing = version !== null;
  const value = formData.get("title");
  const title = typeof value === "string" ? value.trim() : "";
  const rawDescription = formData.get("description");
  const description = typeof rawDescription === "string" ? rawDescription.trim() : "";

  if (!title || title.length > 200 || title.includes("\u0000")) {
    return { status: "validation", message: "Informe um título válido de até 200 caracteres." };
  }
  if (description.length > 4000 || description.includes("\u0000")) {
    return { status: "validation", message: "Informe uma descrição válida de até 4.000 caracteres." };
  }
  if (
    typeof id !== "string" || !taskIdPattern.test(id) ||
    (editing && !validVersion(version))
  ) {
    return { status: "validation", message: "Recarregue a página e tente novamente." };
  }

  const changes: Changes = { title, description: description || null };
  if (!editing || formData.has("mode")) {
    const planning = readPlanning(formData);
    if (typeof planning === "string") return { status: "validation", message: planning };
    Object.assign(changes, planning);
  }
  const dueDate = formData.get("dueDate");
  if (dueDate !== null && dueDate !== "" && !isCivilDate(dueDate)) {
    return { status: "validation", message: "Informe uma data de prazo válida." };
  }
  // In an edit, an omitted deadline preserves the stored value. An empty one clears it.
  if (!editing || dueDate !== null) changes.due_date = dueDate || null;

  const { supabase, user } = session;
  const query = editing
    ? supabase.from("tasks").update(changes)
      .eq("id", id).eq("owner_id", user.id).eq("updated_at", version)
    : supabase.from("tasks").insert({ ...changes, id, owner_id: user.id });
  const { data, error, status } = await query.select(taskEditorFields).maybeSingle();
  let task = data;

  if (error && (editing || error.code !== "23505")) return saveFailure(error, status);
  if (!task) {
    const existing = await supabase.from("tasks").select(taskEditorFields)
      .eq("id", id).eq("owner_id", user.id).maybeSingle();
    if (existing.error) return saveFailure(existing.error, existing.status);
    if (!existing.data || !matchesChanges(existing.data, changes)) {
      return {
        status: "conflict",
        message: editing
          ? "A tarefa mudou ou foi removida. Abra a versão atual antes de salvar de novo."
          : "Esta tentativa conflita com outra tarefa. Confira a lista e recarregue a página.",
      };
    }
    task = existing.data;
  }

  revalidateTaskPages();
  return { status: "saved", message: task.starts_at ? "Evento salvo." : "Tarefa salva.", task, nextId: editing ? undefined : randomUUID() };
}

export async function deleteTask(id: string, version: string): Promise<{ status: "deleted" } | WriteError> {
  const session = await getAuthorizedSession();
  if (!session) return { status: "session", message: "Entre novamente para excluir a tarefa." };
  if (typeof id !== "string" || !taskIdPattern.test(id) || !validVersion(version)) {
    return { status: "validation", message: "Recarregue a página e tente novamente." };
  }

  const { supabase, user } = session;
  const { data, error, status } = await supabase.from("tasks").delete()
    .eq("id", id).eq("owner_id", user.id).eq("updated_at", version).select("id").maybeSingle();
  if (error) return saveFailure(error, status);

  if (!data) {
    const existing = await supabase.from("tasks").select("id").eq("id", id).eq("owner_id", user.id).maybeSingle();
    if (existing.error) return saveFailure(existing.error, existing.status);
    if (existing.data) {
      return { status: "conflict", message: "A tarefa mudou. Carregue a versão atual antes de excluir." };
    }
  }

  revalidateTaskPages();
  return { status: "deleted" };
}

type CompletionResult =
  | { status: "saved"; task: ScheduledTask }
  | WriteError;

export async function setTaskCompletion(id: string, completed: boolean, version: string): Promise<CompletionResult> {
  const session = await getAuthorizedSession();
  if (!session) return { status: "session", message: "Entre novamente para atualizar a tarefa." };
  if (typeof id !== "string" || !taskIdPattern.test(id) || typeof completed !== "boolean" || !validVersion(version)) {
    return { status: "validation", message: "Recarregue a página e tente novamente." };
  }

  const { supabase, user } = session;
  const completedAt = completed ? new Date().toISOString() : null;
  const update = supabase.from("tasks").update({ completed_at: completedAt })
    .eq("id", id).eq("owner_id", user.id).eq("updated_at", version);
  const { data, error } = await (completed
    ? update.is("completed_at", null)
    : update.not("completed_at", "is", null)).select(taskScheduleFields).maybeSingle();

  const retry = { status: "retry", message: "Não foi possível atualizar a tarefa. Tente novamente." } as const;
  if (error) return retry;

  // A repeated action keeps the original completion timestamp and avoids an unrelated version change.
  let task = data;
  if (!task) {
    const existing = await supabase.from("tasks").select(taskScheduleFields)
      .eq("id", id).eq("owner_id", user.id).maybeSingle();
    if (existing.error) return retry;
    task = existing.data;
  }

  revalidateTaskPages();
  if (!task) return { status: "conflict", message: "Esta tarefa não está mais disponível." };
  if (Boolean(task.completed_at) !== completed) {
    return { status: "conflict", message: "A tarefa mudou em outra sessão. Confira a versão atual." };
  }
  return { status: "saved", task };
}
