import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getAuthorizedSession } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";
import styles from "../life-os.module.css";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getAuthorizedSession()) redirect("/dashboard");

  return (
    <main className={styles.login}>
      <section className={`${styles.card} ${styles.stack}`}>
        <p className={styles.brand}>Life OS</p>
        <h1>Entrar</h1>
        {getSupabaseConfig()
          ? <LoginForm />
          : <p className={styles.error}>O acesso ainda precisa ser configurado.</p>}
      </section>
    </main>
  );
}
