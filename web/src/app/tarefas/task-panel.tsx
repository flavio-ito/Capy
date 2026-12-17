"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import styles from "../life-os.module.css";

export function TaskPanel({ closeHref, children }: { closeHref: string; children: ReactNode }) {
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const trigger = document.activeElement;
    heading.current?.focus();
    return () => {
      if (trigger instanceof HTMLElement && trigger !== document.body && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <section className={styles.card + " " + styles.taskPanel} aria-labelledby="task-panel-title"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        router.replace(closeHref, { scroll: false });
      }}>
      <h2 id="task-panel-title" ref={heading} tabIndex={-1}>Editar tarefa</h2>
      {children}
    </section>
  );
}
