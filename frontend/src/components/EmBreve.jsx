export default function EmBreve({ titulo, sessao }) {
  return (
    <section>
      <h1 className="font-serif text-4xl font-medium leading-tight desk:text-5xl">{titulo}</h1>
      <p className="mt-2 text-muted">Esta tela será feita na sessão {sessao}.</p>
    </section>
  );
}