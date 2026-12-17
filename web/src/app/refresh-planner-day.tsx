"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { todayInSaoPaulo } from "@/lib/planner-dates";

export function RefreshPlannerDay({ today }: { today: string }) {
  const router = useRouter();
  useEffect(() => {
    let requestedDay: string | undefined;
    function checkDay() {
      const current = todayInSaoPaulo();
      if (current === today || current === requestedDay) return;
      requestedDay = current;
      router.refresh();
    }
    checkDay();
    const timer = window.setInterval(checkDay, 15_000);
    window.addEventListener("focus", checkDay);
    document.addEventListener("visibilitychange", checkDay);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", checkDay);
      document.removeEventListener("visibilitychange", checkDay);
    };
  }, [router, today]);
  return null;
}
