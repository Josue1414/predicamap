// src/juego/CuadroDialogoArca.jsx
import { useState, useEffect, useMemo, useImperativeHandle, forwardRef } from 'react';

function dividirEnPaginas(texto, maxChars = 105) {
  if (!texto) return [];
  const limpio = texto.trim();
  if (limpio.length <= maxChars) return [limpio];

  const oraciones = limpio.match(/[^.!?¡¿]+[.!?]+|[^.!?]+$/g) || [limpio];
  const paginas = [];
  let actual = '';

  for (const raw of oraciones) {
    const parte = raw.trim();
    if (!parte) continue;
    if (!actual) {
      actual = parte;
    } else if ((actual.length + 1 + parte.length) <= maxChars) {
      actual = `${actual} ${parte}`;
    } else {
      paginas.push(actual);
      actual = parte;
    }
  }
  if (actual) paginas.push(actual);
  return paginas;
}

const CuadroDialogoArca = forwardRef(function CuadroDialogoArca(
  { dialogo, alCerrar, alElegirTema, alCambiarPersonaje, alCuidarDeCerca },
  ref
) {
  const [paginaIdx, setPaginaIdx] = useState(0);
  const [temaActivoIdx, setTemaActivoIdx] = useState(null);

  // Construye las páginas cortas según el contenido del diálogo
  const paginas = useMemo(() => {
    if (!dialogo) return [];
    const lista = dividirEnPaginas(dialogo.texto, 110).map((t) => ({ tipo: 'texto', contenido: t }));
    if (dialogo.curioso) {
      dividirEnPaginas(dialogo.curioso, 115).forEach((t) => lista.push({ tipo: 'curioso', contenido: t }));
    }
    if (dialogo.meta && !dialogo.temas?.length) {
      lista.push({ tipo: 'meta', contenido: dialogo.meta });
    }
    return lista.length ? lista : [{ tipo: 'texto', contenido: '' }];
  }, [dialogo]);

  useEffect(() => {
    setPaginaIdx(0);
    if (!dialogo?.desdeTema) setTemaActivoIdx(null);
  }, [dialogo]);

  const esPrimera = paginaIdx <= 0;
  const esUltima = paginaIdx >= paginas.length - 1;
  const paginaActual = paginas[Math.min(paginaIdx, paginas.length - 1)];

  const avanzarOCerrar = () => {
    if (!esUltima) setPaginaIdx((p) => p + 1);
    else alCerrar?.();
  };

  const retroceder = (e) => {
    e?.stopPropagation();
    if (!esPrimera) setPaginaIdx((p) => p - 1);
  };

  useImperativeHandle(ref, () => ({ avanzarOCerrar }));

  if (!dialogo || !paginaActual) return null;

  return (
    <div
      className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-4 sm:right-4 bg-[#1a110a]/95 border-2 border-amber-400 rounded-xl px-3 py-2 shadow-2xl z-20 cursor-pointer select-none"
      onClick={avanzarOCerrar}
    >
      {/* Cabecera compacta */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm leading-none">{dialogo.icono}</span>
          <h3 className="text-[11px] font-black text-amber-300 uppercase truncate">{dialogo.titulo}</h3>
          {dialogo.badge && (
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${
              dialogo.badge === 'Bloqueado'
                ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
            }`}>
              {dialogo.badge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          {paginas.length > 1 && (
            <span className="text-[10px] font-bold text-amber-200/70">
              {paginaIdx + 1}/{paginas.length}
            </span>
          )}
          <button
            type="button"
            onClick={alCerrar}
            className="text-[11px] font-black text-amber-200/80 hover:text-white px-1"
            aria-label="Cerrar diálogo"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Texto actual (siempre 1-2 líneas compactas) */}
      <p className={`text-xs sm:text-sm leading-snug min-h-[2.1rem] ${
        paginaActual.tipo === 'curioso'
          ? 'text-sky-300 italic font-medium'
          : paginaActual.tipo === 'meta'
            ? 'text-amber-300 font-bold'
            : 'text-amber-50/95'
      }`}>
        {paginaActual.tipo === 'meta' ? `🏆 ${paginaActual.contenido}` : paginaActual.contenido}
      </p>

      {/* Temas de conversación (solo en la última página de charla con familia) */}
      {esUltima && dialogo.temas?.length > 0 && (
        <div
          className="flex flex-wrap gap-1 mt-1.5 pt-1.5 border-t border-[#4a3222]"
          onClick={(e) => e.stopPropagation()}
        >
          {dialogo.temas.map((tema, idx) => (
            <button
              key={tema.etiqueta}
              type="button"
              onClick={() => {
                setTemaActivoIdx(idx);
                alElegirTema?.(tema);
              }}
              className={`arca-btn-retro rounded-md px-2 py-0.5 text-[10px] font-bold ${
                temaActivoIdx === idx ? 'arca-active-tab' : 'text-amber-100'
              }`}
            >
              {tema.etiqueta}
            </button>
          ))}
          {dialogo.esJugable && dialogo.npcId && (
            <button
              type="button"
              onClick={() => alCambiarPersonaje?.(dialogo.npcId)}
              className="arca-btn-retro arca-btn-gold rounded-md px-2 py-0.5 text-[10px] font-extrabold"
            >
              🔄 Usar
            </button>
          )}
        </div>
      )}

      {/* Barra inferior: Atrás / Continuar */}
      <div
        className="flex items-center justify-between gap-2 mt-1.5 pt-1 border-t border-[#3b2618]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          disabled={esPrimera}
          onClick={retroceder}
          className={`arca-btn-retro rounded-md px-2 py-0.5 text-[10px] font-bold ${
            esPrimera ? 'opacity-30 cursor-not-allowed text-amber-200' : 'text-amber-100'
          }`}
        >
          ◀ Atrás
        </button>

        {dialogo.badge === 'Pareja desbloqueada' && alCuidarDeCerca && (
          <button
            type="button"
            onClick={() => alCuidarDeCerca(dialogo)}
            className="arca-btn-retro arca-btn-emerald rounded-md px-2 py-0.5 text-[10px] font-extrabold"
          >
            💛 Cuidar de cerca
          </button>
        )}

        <span className="text-[9px] text-amber-200/55 hidden sm:inline">
          {esUltima ? 'Toca para cerrar' : 'Toca para continuar'}
        </span>

        <button
          type="button"
          onClick={avanzarOCerrar}
          className="arca-btn-retro arca-btn-gold rounded-md px-2.5 py-0.5 text-[10px] font-extrabold flex items-center gap-1"
        >
          <span>{esUltima ? 'OK' : 'Siguiente'}</span>
          <span className={!esUltima ? 'animate-pulse' : ''}>{esUltima ? '✓' : '▶'}</span>
        </button>
      </div>
    </div>
  );
});

export default CuadroDialogoArca;