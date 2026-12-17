"use client";

import { useActionState } from "react";
import { logout } from "../login/actions";
import styles from "../life-os.module.css";

export function LogoutForm() {
  const [error, submit, pending] = useActionState(logout, "");

  return (
    <form action={submit} className={styles.logout}>
      <button className={styles.secondary} disabled={pending}>
        {pending ? "Saindo…" : "Sair"}
      </button>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </form>
  );
}
