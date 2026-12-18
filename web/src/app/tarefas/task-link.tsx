"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import styles from "../life-os.module.css";
import { CompletionTitle } from "./task-completion";

function EditorPending() {
  const { pending } = useLinkStatus();
  return pending ? <span className={styles.taskMeta} role="status">Abrindo editor…</span> : null;
}

export function TaskLink({ id, href, title, completed, selected, children }: {
  id: string;
  href: string;
  title: string;
  completed: boolean;
  selected?: boolean;
  children?: ReactNode;
}) {
  const router = useRouter();
  return (
    <Link className={styles.taskLink} href={href} prefetch={false} scroll={false}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") router.prefetch(href); }}
      onFocus={() => router.prefetch(href)}
      aria-current={selected ? "true" : undefined}>
      <CompletionTitle id={id} completed={completed}>{title}</CompletionTitle>
      {children}
      <EditorPending />
    </Link>
  );
}
