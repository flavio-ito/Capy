import Link from "next/link";
import type { ReactNode } from "react";
import styles from "../life-os.module.css";

export function TaskLink({ href, title, completed, selected, children }: {
  href: string;
  title: string;
  completed: boolean;
  selected?: boolean;
  children?: ReactNode;
}) {
  return (
    <Link className={styles.taskLink} href={href} prefetch={false} scroll={false}
      aria-current={selected ? "true" : undefined}>
      <span className={styles.taskTitle} data-completed={completed}>{title}</span>
      {children}
    </Link>
  );
}
