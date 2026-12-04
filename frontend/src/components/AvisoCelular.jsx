import { Info } from 'lucide-react';

// Recado discreto (só para a administradora): a cliente está sem celular.
export default function AvisoCelular({ children }) {
  return (
    <div role="note" className="flex items-start gap-2.5 rounded-xl bg-warn-bg px-3.5 py-2.5 text-[13px] text-warn-fg">
      <Info size={16} className="mt-0.5 flex-none" aria-hidden="true" />
      <p className="min-w-0 break-words">{children}</p>
    </div>
  );
}