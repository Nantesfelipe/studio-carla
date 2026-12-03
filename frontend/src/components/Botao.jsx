export default function Botao({ variante = 'primario', carregando = false, className = '', children, ...props }) {
  const base =
    'inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-semibold transition-colors disabled:opacity-60';
  const variantes = {
    primario: 'bg-plum text-white hover:bg-plum-dark',
    contorno: 'border border-field text-plum-dark hover:bg-tint',
  };
  return (
    <button className={`${base} ${variantes[variante]} ${className}`} {...props} disabled={carregando || props.disabled}>
      {carregando ? 'Aguarde...' : children}
    </button>
  );
}