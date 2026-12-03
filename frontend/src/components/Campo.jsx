import { forwardRef, useId } from 'react';

const Campo = forwardRef(function Campo({ rotulo, erro, className = '', ...props }, ref) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {rotulo}
      </label>
      <input
        id={id}
        ref={ref}
        aria-invalid={erro ? 'true' : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={`h-12 w-full min-w-0 rounded-xl border border-field bg-white px-3.5 text-ink placeholder:text-muted ${className}`}
        {...props}
      />
      {erro && (
        <p id={`${id}-erro`} className="text-[13px] text-bad-fg">
          {erro}
        </p>
      )}
    </div>
  );
});

export default Campo;