"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import styles from "../life-os.module.css";

export function TaskDialog({ title, closeHref, children }: {
  title: string;
  closeHref: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} className={styles.taskDialog} aria-labelledby="task-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        router.replace(closeHref, { scroll: false });
      }}>
      <h2 id="task-dialog-title">{title}</h2>
      {children}
    </dialog>
  );
}
