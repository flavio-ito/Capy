"use client";

import { useActionState, useState } from "react";
import { login } from "./actions";
import styles from "../life-os.module.css";

export function LoginForm() {
  const [error, submit, pending] = useActionState(login, "");
  const [email, setEmail] = useState("");

  return (
    <form action={submit} className={styles.stack}>
      <label className={styles.field}>
        E-mail
        <input name="email" type="email" autoComplete="username" maxLength={254}
          value={email} onChange={(event) => setEmail(event.target.value)} required />
      </label>
      <label className={styles.field}>
        Senha
        <input name="password" type="password" autoComplete="current-password"
          maxLength={4096} required />
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button className={styles.primary} disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
