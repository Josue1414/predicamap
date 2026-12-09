// src/juego/ControlesMoviles.jsx
export default function ControlesMoviles({ alCambiarDireccion, alAccion, etiquetaAccion }) {
  const crearEventos = (dir) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      alCambiarDireccion?.(dir, true);
    },
    onPointerUp: (e) => {
      e.preventDefault();
      alCambiarDireccion?.(dir, false);
    },
    onPointerCancel: () => alCambiarDireccion?.(dir, false),
    onPointerLeave: () => alCambiarDireccion?.(dir, false)
  });

  return (
    <section className="w-full max-w-6xl flex items-center justify-between px-3 pt-1 pb-1.5 shrink-0">
      <div className="grid grid-cols-3 gap-1 w-32 h-32">
        <div />
        <button type="button" className="arca-dpad-btn rounded-xl flex items-center justify-center text-base font-bold" aria-label="Arriba" {...crearEventos('up')}>▲</button>
        <div />
        <button type="button" className="arca-dpad-btn rounded-xl flex items-center justify-center text-base font-bold" aria-label="Izquierda" {...crearEventos('left')}>◀</button>
        <div className="rounded-xl bg-[#241811] border border-[#4a3222] flex items-center justify-center text-[10px] text-amber-500/60">✦</div>
        <button type="button" className="arca-dpad-btn rounded-xl flex items-center justify-center text-base font-bold" aria-label="Derecha" {...crearEventos('right')}>▶</button>
        <div />
        <button type="button" className="arca-dpad-btn rounded-xl flex items-center justify-center text-base font-bold" aria-label="Abajo" {...crearEventos('down')}>▼</button>
        <div />
      </div>

      <div className="flex flex-col items-center gap-1 pr-1">
        <button
          type="button"
          onClick={alAccion}
          className="arca-action-btn w-20 h-20 rounded-full flex flex-col items-center justify-center text-white font-extrabold text-[11px] tracking-wide"
        >
          <span className="text-lg leading-none mb-0.5">✨</span>
          <span>ACCIÓN</span>
        </button>
        <span className="text-[10px] text-amber-200/80 font-semibold max-w-[min(240px,calc(100vw-150px))] whitespace-normal break-words text-center leading-snug">
          {etiquetaAccion || 'Interactuar'}
        </span>
      </div>
    </section>
  );
}