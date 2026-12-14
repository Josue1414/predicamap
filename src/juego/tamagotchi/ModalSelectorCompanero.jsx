// src/juego/tamagotchi/ModalSelectorCompanero.jsx
import { useState } from 'react';
import { LISTA_ANIMALES } from '../../utilidades/animalitos';
import {
  COSTO_ACORTAR_HOJAS, DIAS_REDUCIDOS_POR_CANJE,
  obtenerConfigTamagotchi, obtenerNivelPorXp
} from './catalogoTamagotchi';

function diasRestantes(ts) {
  if (!ts) return 0;
  return Math.max(1, Math.ceil((ts - Date.now()) / (24 * 3600 * 1000)));
}

export default function ModalSelectorCompanero({
  desbloqueadosIds = [],
  mascotas = {},
  activoId,
  hojasOlivo = 0,
  alElegir,
  alAcortarDescanso,
  alCerrar
}) {
  const [adoptando, setAdoptando] = useState(null);
  const [nombreInput, setNombreInput] = useState('');

  const disponibles = LISTA_ANIMALES
    .filter((a) => desbloqueadosIds.includes(a.id))
    .sort((a, b) => Number(Boolean(obtenerConfigTamagotchi(b.id))) - Number(Boolean(obtenerConfigTamagotchi(a.id))));

  const iniciarSeleccion = (animal) => {
    const yaExiste = mascotas[animal.id];
    if (yaExiste) {
      alElegir(animal.id, yaExiste.nombre);
      alCerrar?.();
      return;
    }
    setAdoptando(animal);
    setNombreInput(animal.id === 'pandas' ? 'Bambú' : animal.nombre.split(' ')[0]);
  };

  const confirmarAdopcion = (e) => {
    e.preventDefault();
    if (!adoptando) return;
    alElegir(adoptando.id, nombreInput.trim() || adoptando.nombre);
    setAdoptando(null);
    alCerrar?.();
  };

  return (
    <div className="fixed inset-0 z-[5600] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3" onClick={alCerrar}>
      <div
        className="bg-[#231710] border-2 border-[#7c5539] rounded-2xl w-full max-w-2xl max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#1a110b] border-b border-[#5c3d28] flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs sm:text-sm font-black text-amber-300 uppercase">Elegir Compañero del Arca</h3>
            <p className="text-[11px] text-amber-100/70">Solo aparecen los animales que ya desbloqueaste.</p>
          </div>
          <button type="button" onClick={alCerrar} className="arca-btn-retro rounded-lg px-2.5 py-1 text-xs font-bold text-amber-100">✕</button>
        </div>

        {adoptando ? (
          <form onSubmit={confirmarAdopcion} className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{adoptando.icono}</span>
              <div>
                <h4 className="text-sm font-black text-amber-200">¡Vas a cuidar a {adoptando.nombre}!</h4>
                <p className="text-xs text-amber-100/75">Ponle un nombre cariñoso para tu rincón del Arca.</p>
              </div>
            </div>
            <input
              type="text"
              value={nombreInput}
              maxLength={18}
              autoFocus
              onChange={(e) => setNombreInput(e.target.value)}
              placeholder="Ej. Bambú"
              className="w-full bg-[#140d08] border-2 border-amber-400/70 rounded-xl px-3 py-2 text-sm font-bold text-amber-50 outline-none"
            />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setAdoptando(null)} className="arca-btn-retro rounded-lg px-3 py-1.5 text-xs font-bold text-amber-100">
                Cancelar
              </button>
              <button type="submit" className="arca-btn-retro arca-btn-emerald rounded-lg px-4 py-1.5 text-xs font-black">
                💛 Empezar a cuidar
              </button>
            </div>
          </form>
        ) : (
          <div className="p-3.5 overflow-y-auto arca-scroll grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {disponibles.length === 0 && (
              <p className="text-xs text-amber-200/80 col-span-full text-center py-6">
                Aún no tienes animales desbloqueados en el Arca.
              </p>
            )}
            {disponibles.map((a) => {
              const guardada = mascotas[a.id];
              const tieneHD = Boolean(obtenerConfigTamagotchi(a.id));
              const enDescanso = Boolean(guardada?.descansoHasta && guardada.descansoHasta > Date.now());
              const nivel = guardada ? obtenerNivelPorXp(guardada.vinculoXp) : null;
              const esActivo = activoId === a.id;

              return (
                <div
                  key={a.id}
                  className={`rounded-xl p-2.5 border flex flex-col justify-between gap-2 ${
                    esActivo ? 'bg-[#2c2415] border-amber-400' : 'bg-[#1a120d] border-[#4a3222]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-2xl shrink-0">{a.icono}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-amber-100 truncate">
                            {guardada ? guardada.nombre : a.nombre}
                          </span>
                          {tieneHD && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-600/30 text-emerald-300 border border-emerald-500/40">
                              Animado
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-amber-200/70 truncate">
                          {nivel ? `Nv.${nivel.nivel} • ${nivel.titulo}` : a.nombre}
                        </p>
                      </div>
                    </div>
                  </div>

                  {enDescanso ? (
                    <div className="space-y-1.5">
                      <p className="text-[10px] text-rose-300 font-bold">
                        🛌 En su corral recuperándose ({diasRestantes(guardada.descansoHasta)} días restantes)
                      </p>
                      <button
                        type="button"
                        disabled={hojasOlivo < COSTO_ACORTAR_HOJAS}
                        onClick={() => alAcortarDescanso(a.id)}
                        className="w-full arca-btn-retro arca-btn-gold rounded-lg py-1 text-[10px] font-black disabled:opacity-40"
                      >
                        🌿 Acortar -{DIAS_REDUCIDOS_POR_CANJE}d ({COSTO_ACORTAR_HOJAS} 🌿)
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => iniciarSeleccion(a)}
                      className={`w-full arca-btn-retro rounded-lg py-1.5 text-xs font-extrabold ${
                        esActivo ? 'arca-active-tab' : 'text-amber-100'
                      }`}
                    >
                      {esActivo ? '✓ Cuidando ahora' : (guardada ? 'Elegir compañero' : 'Adoptar y cuidar')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}