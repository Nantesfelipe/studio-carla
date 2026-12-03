import { iniciais } from '../lib/formatar.js';

export default function Avatar({ nome, inativa = false, className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-10 w-10 flex-none items-center justify-center rounded-full text-sm font-semibold ${
        inativa ? 'bg-neutral-bg text-neutral-fg' : 'bg-chip-bg text-plum-dark'
      } ${className}`}
    >
      {iniciais(nome)}
    </span>
  );
}