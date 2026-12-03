const TONS = {
  ok: 'bg-ok-bg text-ok-fg',
  aviso: 'bg-warn-bg text-warn-fg',
  erro: 'bg-bad-bg text-bad-fg',
  neutro: 'bg-neutral-bg text-neutral-fg',
};

export default function Chip({ tom = 'neutro', children }) {
  return (
    <span
      className={`inline-flex flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${TONS[tom]}`}
    >
      {children}
    </span>
  );
}