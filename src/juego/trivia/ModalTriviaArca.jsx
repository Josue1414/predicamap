// src/juego/trivia/ModalTriviaArca.jsx
import { useState, useMemo } from 'react';
import { NIVELES_TRIVIA, RECOMPENSAS_TRIVIA, obtenerNivelTrivia } from './index';

export default function ModalTriviaArca({
  progresoTrivia,
  alCerrar,
  alAbrirColeccion,
  alDesbloquearRecompensa
}) {
  const [tab, setTab] = useState('jugar'); // 'jugar' | 'recompensas'
  const [nivelId, setNivelId] = useState('bajo');
  const [indice, setIndice] = useState(0);
  const [seleccion, setSeleccion] = useState(null);
  const [ultimoPremio, setUltimoPremio] = useState(null);
  const [mensajeCanje, setMensajeCanje] = useState('');

  const nivel = useMemo(() => obtenerNivelTrivia(nivelId), [nivelId]);
  const respondidasSet = useMemo(
    () => new Set(progresoTrivia.respondidasIds || []),
    [progresoTrivia.respondidasIds]
  );

  // Muestra primero preguntas pendientes del nivel; si completó todas, permite repasar
  const preguntasOrdenadas = useMemo(() => {
    const pendientes = nivel.preguntas.filter((p) => !respondidasSet.has(p.id));
    const hechas = nivel.preguntas.filter((p) => respondidasSet.has(p.id));
    return [...pendientes, ...hechas];
  }, [nivel, nivelId]); // Reordena solo al cambiar de nivel

  const preguntaActual = preguntasOrdenadas[indice % preguntasOrdenadas.length];

  const cambiarNivel = (nuevoId) => {
    setNivelId(nuevoId);
    setIndice(0);
    setSeleccion(null);
    setUltimoPremio(null);
  };

  const elegirOpcion = (idx) => {
    if (seleccion !== null || !preguntaActual) return;
    setSeleccion(idx);
    const esCorrecta = idx === preguntaActual.correcta;
    const res = progresoTrivia.registrarRespuesta(preguntaActual.id, esCorrecta, nivel.puntos);
    setUltimoPremio({ esCorrecta, ...res });
  };

  const siguientePregunta = () => {
    setSeleccion(null);
    setUltimoPremio(null);
    setIndice((prev) => (prev + 1) % preguntasOrdenadas.length);
  };

  const manejarCanje = (rec) => {
    const res = progresoTrivia.canjearRecompensa(rec.id);
    setMensajeCanje(res.msg);
    if (res.ok) alDesbloquearRecompensa?.(rec);
    setTimeout(() => setMensajeCanje(''), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-[5500] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5"
      onClick={alCerrar}
    >
      <div
        className="bg-[#231710] border-2 border-[#7c5539] rounded-2xl w-full max-w-2xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="px-4 py-3 bg-[#1a110b] border-b border-[#5c3d28] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs sm:text-sm font-black text-amber-300 uppercase flex items-center gap-1.5">
              <span>📜</span> Libro de Bitácora — Ayuda a Noé
            </h2>
            <p className="text-[11px] text-amber-100/70">
              Responde preguntas bíblicas (TNM) y gana Hojas de Olivo.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-[#120b07] border border-emerald-500/40 rounded-lg px-2.5 py-1 text-xs font-extrabold text-emerald-300">
              🌿 {progresoTrivia.hojasOlivo}
            </div>
            <div className="bg-[#120b07] border border-amber-500/40 rounded-lg px-2 py-1 text-[11px] font-bold text-amber-300">
              🔥 {progresoTrivia.rachaActual}
            </div>
            <button
              type="button"
              onClick={alCerrar}
              className="arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold text-amber-100"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Pestañas principales */}
        <div className="px-4 py-2 bg-[#2a1c14] border-b border-[#4a3222] flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTab('jugar')}
              className={`arca-btn-retro rounded-lg px-3 py-1 text-xs font-bold ${tab === 'jugar' ? 'arca-active-tab' : 'text-amber-100'}`}
            >
              ❓ Trivia Bíblica
            </button>
            <button
              type="button"
              onClick={() => setTab('recompensas')}
              className={`arca-btn-retro rounded-lg px-3 py-1 text-xs font-bold ${tab === 'recompensas' ? 'arca-active-tab' : 'text-amber-100'}`}
            >
              🎁 Recompensas
            </button>
          </div>
          {alAbrirColeccion && (
            <button
              type="button"
              onClick={() => { alCerrar(); alAbrirColeccion(); }}
              className="arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold text-amber-200"
            >
              🐾 Ver Colección
            </button>
          )}
        </div>

        {/* Contenido */}
        <div className="p-4 overflow-y-auto arca-scroll space-y-3">
          {tab === 'jugar' && preguntaActual && (
            <>
              {/* Selector de dificultad */}
              <div className="grid grid-cols-3 gap-2">
                {NIVELES_TRIVIA.map((n) => {
                  const completadas = n.preguntas.filter((p) => respondidasSet.has(p.id)).length;
                  const activo = n.id === nivelId;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => cambiarNivel(n.id)}
                      className={`arca-btn-retro rounded-xl p-2 text-left ${activo ? 'arca-active-tab' : 'text-amber-100'}`}
                    >
                      <div className="flex items-center justify-between text-xs font-black">
                        <span>{n.titulo}</span>
                        <span>+{n.puntos}🌿</span>
                      </div>
                      <div className={`text-[10px] mt-0.5 font-semibold ${activo ? 'text-[#3b220c]' : 'text-amber-200/70'}`}>
                        {completadas}/{n.preguntas.length} dominadas
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Tarjeta de pregunta */}
              <div className="bg-[#18100a] border border-[#5c3d28] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-bold text-amber-300/80">
                  <span>Pregunta {(indice % preguntasOrdenadas.length) + 1} de {preguntasOrdenadas.length}</span>
                  {respondidasSet.has(preguntaActual.id) && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      ✓ Repaso (+2🌿)
                    </span>
                  )}
                </div>

                <p className="text-sm sm:text-base font-extrabold text-amber-50 leading-snug">
                  {preguntaActual.pregunta}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {preguntaActual.opciones.map((op, i) => {
                    const respondida = seleccion !== null;
                    const esCorrecta = i === preguntaActual.correcta;
                    const esElegida = i === seleccion;
                    let estilo = 'bg-[#2c1e15] hover:bg-[#3a281c] border-[#6e4c34] text-amber-100';
                    if (respondida) {
                      if (esCorrecta) estilo = 'bg-emerald-700/80 border-emerald-400 text-white';
                      else if (esElegida) estilo = 'bg-rose-800/80 border-rose-400 text-white';
                      else estilo = 'bg-[#1c130d] border-[#3d281b] text-amber-100/45';
                    }
                    return (
                      <button
                        key={op}
                        type="button"
                        disabled={respondida}
                        onClick={() => elegirOpcion(i)}
                        className={`text-left px-3 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all ${estilo}`}
                      >
                        <span className="opacity-70 mr-1.5">{String.fromCharCode(65 + i)}.</span>
                        {op}
                      </button>
                    );
                  })}
                </div>

                {/* Explicación y cita bíblica */}
                {seleccion !== null && (
                  <div className={`rounded-xl p-3 border text-xs space-y-1.5 ${
                    ultimoPremio?.esCorrecta
                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-100'
                      : 'bg-rose-950/60 border-rose-500/50 text-rose-100'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-black">
                      <span>
                        {ultimoPremio?.esCorrecta
                          ? `¡Correcto! +${ultimoPremio.ganado} 🌿${ultimoPremio.bonoRacha ? ` (+${ultimoPremio.bonoRacha} 🌿 bono racha)` : ''}`
                          : 'No era esa opción, ¡pero ya lo aprendiste!'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/40 text-amber-300">
                        📖 {preguntaActual.cita}
                      </span>
                    </div>
                    <p className="text-amber-50/90 leading-relaxed">{preguntaActual.explicacion}</p>
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={siguientePregunta}
                        className="arca-btn-retro arca-btn-gold rounded-lg px-4 py-1.5 text-xs font-extrabold"
                      >
                        Siguiente pregunta ▶
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'recompensas' && (
            <div className="space-y-2.5">
              <p className="text-xs text-amber-100/80">
                Canjea tus <strong>Hojas de Olivo (🌿)</strong> para traer parejas especiales al ala derecha del Piso 3 sin esperar a fin de mes.
              </p>
              {mensajeCanje && (
                <div className="bg-emerald-950/80 border border-emerald-400/60 text-emerald-200 rounded-lg px-3 py-2 text-xs font-bold">
                  {mensajeCanje}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {RECOMPENSAS_TRIVIA.map((rec) => {
                  const canjeada = progresoTrivia.recompensasIds.includes(rec.id);
                  const alcanza = progresoTrivia.hojasOlivo >= rec.costo;
                  return (
                    <div
                      key={rec.id}
                      className={`rounded-xl p-3 border flex flex-col justify-between gap-2 ${
                        canjeada ? 'bg-[#252b1f] border-emerald-500/50' : 'bg-[#1a120d] border-[#5c3d28]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="text-2xl">{rec.icono}</span>
                        <div>
                          <h4 className="text-xs font-black text-amber-100">{rec.titulo}</h4>
                          <p className="text-[11px] text-amber-200/75 mt-0.5 leading-snug">{rec.descripcion}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={canjeada || !alcanza}
                        onClick={() => manejarCanje(rec)}
                        className={`w-full py-1.5 rounded-lg text-xs font-extrabold border ${
                          canjeada
                            ? 'bg-emerald-700/40 text-emerald-300 border-emerald-500/40 cursor-default'
                            : alcanza
                              ? 'arca-btn-retro arca-btn-gold'
                              : 'bg-[#241811] text-amber-200/40 border-[#4a3222] cursor-not-allowed'
                        }`}
                      >
                        {canjeada ? '✓ Desbloqueado en Piso 3' : `Canjear por ${rec.costo} 🌿`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}