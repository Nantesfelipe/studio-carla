import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({ aberto, aoFechar, titulo, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      onClick={(e) => {
        if (e.target === ref.current) aoFechar();
      }}
      aria-label={titulo}
      className="m-auto w-[calc(100%-32px)] max-w-lg rounded-2xl bg-bg p-0 text-ink backdrop:bg-ink/40"
    >
      {aberto && (
        <div className="max-h-[90dvh] overflow-y-auto p-5 desk:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <h2 className="font-serif text-[28px] font-semibold leading-tight">{titulo}</h2>
            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar"
              className="flex h-9 w-9 flex-none items-center justify-center rounded-lg text-muted hover:bg-tint"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}