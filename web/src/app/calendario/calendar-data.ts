import { civilDay, civilKey } from "@/lib/planner-dates";
import type { ScheduledTask } from "@/lib/tasks";

export type DayEntry = { task: ScheduledTask; planned: boolean; due: boolean };

export function monthGrid(month: string) {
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

export function adjacentMonth(month: string, increment: number) {
  const date = civilDay(month + "-01");
  date.setUTCMonth(date.getUTCMonth() + increment);
  return civilKey(date);
}

export function calendarHref(day: string, task?: string, schedulePage?: number) {
  const query = new URLSearchParams({ dia: day });
  if (task) query.set("tarefa", task);
  if (schedulePage) query.set("agendar", String(schedulePage));
  return "/calendario?" + query;
}

