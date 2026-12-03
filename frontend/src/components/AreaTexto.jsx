import { forwardRef, useId } from 'react';

const AreaTexto = forwardRef(function AreaTexto({ rotulo, ajuda, erro, className = '', ...props }, ref) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {rotulo}
      </label>
      <textarea
        id={id}
        ref={ref}
        rows={3}
        aria-invalid={erro ? 'true' : undefined}
        aria-describedby={erro ? `${id}-erro` : ajuda ? `${id}-ajuda` : undefined}
        className={`w-full min-w-0 resize-y rounded-xl border border-field bg-white px-3.5 py-3 text-ink placeholder:text-muted ${className}`}
        {...props}
      />
      {ajuda && !erro && (
        <p id={`${id}-ajuda`} className="text-xs text-muted">
          {ajuda}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className="text-[13px] text-bad-fg">
          {erro}
        </p>
      )}
    </div>
  );
});

export default AreaTexto;
