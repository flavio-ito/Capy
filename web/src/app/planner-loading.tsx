export function PlannerLoading({ title }: { title: string }) {
  return (
    <p role="status" style={{ padding: 24 }}>
      Carregando {title.toLocaleLowerCase("pt-BR")}…
    </p>
  );
}