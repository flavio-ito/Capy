"use client";

import styles from "./life-os.module.css";

export default function PlannerError({ retry }: { retry: () => void }) {
  return (
    <main className={styles.login}>
      <section className={styles.card + " " + styles.stack} role="alert">
        <h1>Não foi possível abrir o Life OS</h1>
        <p>Tente carregar a página novamente.</p>
        <button type="button" className={styles.primary} onClick={retry}>Tentar novamente</button>
      </section>
    </main>
  );
}
