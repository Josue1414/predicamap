import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Pencil, Trash2, X } from 'lucide-react';
import { useAlertas } from '../../context/ContextoAlertas';

const TIPOS_NOTA = ['estudio', 'revisita', 'nota'];

const COLORES_NOTA = [
  { id: 'amarillo', nombre: 'Amarillo', muestra: 'bg-amber-300', tarjeta: 'border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/50', texto: 'text-amber-950 dark:text-amber-100' },
  { id: 'rosa', nombre: 'Rosa', muestra: 'bg-pink-300', tarjeta: 'border-pink-300 bg-pink-50 dark:border-pink-700 dark:bg-pink-950/50', texto: 'text-pink-950 dark:text-pink-100' },
  { id: 'verde', nombre: 'Verde', muestra: 'bg-emerald-300', tarjeta: 'border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/50', texto: 'text-emerald-950 dark:text-emerald-100' },
  { id: 'azul', nombre: 'Azul', muestra: 'bg-sky-300', tarjeta: 'border-sky-300 bg-sky-50 dark:border-sky-700 dark:bg-sky-950/50', texto: 'text-sky-950 dark:text-sky-100' },
  { id: 'lila', nombre: 'Lila', muestra: 'bg-violet-300', tarjeta: 'border-violet-300 bg-violet-50 dark:border-violet-700 dark:bg-violet-950/50', texto: 'text-violet-950 dark:text-violet-100' },
  { id: 'naranja', nombre: 'Naranja', muestra: 'bg-orange-300', tarjeta: 'border-orange-300 bg-orange-50 dark:border-orange-700 dark:bg-orange-950/50', texto: 'text-orange-950 dark:text-orange-100' },
  { id: 'rojo', nombre: 'Rojo', muestra: 'bg-red-300', tarjeta: 'border-red-300 bg-red-50 dark:border-red-700 dark:bg-red-950/50', texto: 'text-red-950 dark:text-red-100' },
  { id: 'turquesa', nombre: 'Turquesa', muestra: 'bg-cyan-300', tarjeta: 'border-cyan-300 bg-cyan-50 dark:border-cyan-700 dark:bg-cyan-950/50', texto: 'text-cyan-950 dark:text-cyan-100' },
  { id: 'gris', nombre: 'Gris', muestra: 'bg-slate-300', tarjeta: 'border-slate-300 bg-slate-100 dark:border-slate-600 dark:bg-slate-800', texto: 'text-slate-900 dark:text-slate-100' },
  { id: 'cafe', nombre: 'Café', muestra: 'bg-amber-700', tarjeta: 'border-amber-700 bg-orange-100 dark:border-amber-800 dark:bg-amber-950/70', texto: 'text-amber-950 dark:text-amber-100' },
  { id: 'lima', nombre: 'Lima', muestra: 'bg-lime-300', tarjeta: 'border-lime-300 bg-lime-50 dark:border-lime-700 dark:bg-lime-950/50', texto: 'text-lime-950 dark:text-lime-100' }
];

const formatearFecha = (fecha) => {
  const [año, mes, dia] = fecha.split('-').map(Number);
  return new Date(año, mes - 1, dia).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

const obtenerNotasGuardadas = (registro) => {
  if (Array.isArray(registro?.diarioPersonal)) return registro.diarioPersonal;

  const agendaAnterior = registro?.agenda;
  if (!agendaAnterior || (!agendaAnterior.nota && agendaAnterior.tipoVisita === 'ninguna')) return [];

  return [{
    id: 'nota-anterior',
    tipo: ['estudio', 'revisita'].includes(agendaAnterior.tipoVisita) ? agendaAnterior.tipoVisita : 'nota',
    titulo: '',
    texto: agendaAnterior.nota || '',
    color: 'amarillo'
  }];
};

const crearIdNota = () => `nota-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export default function VentanaDetalleDiaProgreso({
  fecha,
  registro,
  alCerrar,
  alGuardarHoras,
  alGuardarDiario
}) {
  const minutosRegistrados = Math.round((registro?.horas || 0) * 60);
  const [horas, setHoras] = useState(String(Math.floor(minutosRegistrados / 60)));
  const [minutos, setMinutos] = useState(String(minutosRegistrados % 60));
  const [notas, setNotas] = useState(() => obtenerNotasGuardadas(registro));
  const [notaExpandida, setNotaExpandida] = useState(null);
  const [notaEditando, setNotaEditando] = useState(null);
  const [tipoNota, setTipoNota] = useState('estudio');
  const [tituloNota, setTituloNota] = useState('');
  const [textoNota, setTextoNota] = useState('');
  const [colorNota, setColorNota] = useState('amarillo');
  const [errorHoras, setErrorHoras] = useState('');
  const [errorDiario, setErrorDiario] = useState('');
  const [horasGuardadas, setHorasGuardadas] = useState(false);
  const [diarioAbierto, setDiarioAbierto] = useState(false);
  const confirmacionActiva = useRef(false);
  const { mostrarConfirmacion } = useAlertas();

  useEffect(() => {
    const manejarEscape = (evento) => {
      if (evento.key === 'Escape' && !confirmacionActiva.current) alCerrar();
    };

    window.addEventListener('keydown', manejarEscape);
    return () => window.removeEventListener('keydown', manejarEscape);
  }, [alCerrar]);

  if (!fecha) return null;

  const guardarHoras = (evento) => {
    evento.preventDefault();
    const horasNumero = Number(horas);
    const minutosNumero = Number(minutos);

    if (!Number.isInteger(horasNumero) || !Number.isInteger(minutosNumero)
      || horasNumero < 0 || horasNumero > 24 || minutosNumero < 0 || minutosNumero > 59
      || (horasNumero === 24 && minutosNumero > 0)) {
      setErrorHoras('Ingresa horas enteras y minutos entre 0 y 59. El máximo diario es 24 horas.');
      setHorasGuardadas(false);
      return;
    }

    const guardado = alGuardarHoras(fecha, horasNumero + minutosNumero / 60);
    if (guardado) {
      setErrorHoras('');
      setHorasGuardadas(true);
    } else {
      setErrorHoras('No se pudieron guardar las horas. Verifica los datos e inténtalo de nuevo.');
      setHorasGuardadas(false);
    }
  };

  const limpiarFormularioNota = () => {
    setNotaEditando(null);
    setTipoNota('estudio');
    setTituloNota('');
    setTextoNota('');
    setColorNota('amarillo');
    setErrorDiario('');
  };

  const guardarNota = (evento) => {
    evento.preventDefault();
    const titulo = tituloNota.trim();
    const texto = textoNota.trim();
    if (tipoNota === 'nota' && !titulo && !texto) {
      setErrorDiario('Escribe un título o una nota antes de guardarla.');
      return;
    }

    const nota = {
      id: notaEditando || crearIdNota(),
      tipo: tipoNota,
      titulo,
      texto,
      color: colorNota
    };
    const siguientesNotas = notaEditando
      ? notas.map((notaActual) => notaActual.id === notaEditando ? nota : notaActual)
      : [...notas, nota];

    if (!alGuardarDiario(fecha, siguientesNotas)) {
      setErrorDiario('No se pudo guardar la nota. Inténtalo de nuevo.');
      return;
    }

    setNotas(siguientesNotas);
    setNotaExpandida(nota.id);
    limpiarFormularioNota();
  };

  const editarNota = (nota) => {
    setNotaEditando(nota.id);
    setTipoNota(nota.tipo);
    setTituloNota(nota.titulo);
    setTextoNota(nota.texto);
    setColorNota(nota.color);
    setErrorDiario('');
  };

  const eliminarNota = async (id) => {
    if (confirmacionActiva.current) return;
    confirmacionActiva.current = true;
    let confirmado;
    try {
      confirmado = await mostrarConfirmacion(
        'Eliminar nota',
        '¿Estás seguro de que quieres eliminar esta nota del diario personal? Esta acción no se puede deshacer.',
        'danger',
        'Sí, eliminar'
      );
    } finally {
      confirmacionActiva.current = false;
    }

    if (!confirmado) return;

    const siguientesNotas = notas.filter((nota) => nota.id !== id);
    if (!alGuardarDiario(fecha, siguientesNotas)) {
      setErrorDiario('No se pudo eliminar la nota. Inténtalo de nuevo.');
      return;
    }
    setNotas(siguientesNotas);
    if (notaExpandida === id) setNotaExpandida(null);
    if (notaEditando === id) limpiarFormularioNota();
    setErrorDiario('');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[6000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={alCerrar}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalle-dia-progreso-titulo"
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-6"
        onClick={(evento) => evento.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 id="detalle-dia-progreso-titulo" className="text-lg font-black capitalize text-slate-900 dark:text-slate-100">
              {formatearFecha(fecha)}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Detalle de actividad del día</p>
          </div>
          <button
            type="button"
            onClick={alCerrar}
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            aria-label="Cerrar detalle del día"
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={guardarHoras} className="mb-6 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <fieldset>
            <legend className="mb-2 text-sm font-bold text-slate-700 dark:text-slate-200">Horas predicadas</legend>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Horas
                <input
                  type="number"
                  min="0"
                  max="24"
                  step="1"
                  value={horas}
                  onChange={(evento) => {
                    setHoras(evento.target.value);
                    setHorasGuardadas(false);
                  }}
                  className="mt-1 min-h-12 w-full rounded-xl border border-slate-200 bg-white p-3 text-base font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
              </label>
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Minutos
                <input
                  type="number"
                  min="0"
                  max="59"
                  step="1"
                  value={minutos}
                  onChange={(evento) => {
                    setMinutos(evento.target.value);
                    setHorasGuardadas(false);
                  }}
                  className="mt-1 min-h-12 w-full rounded-xl border border-slate-200 bg-white p-3 text-base font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
              </label>
            </div>
          </fieldset>
          {errorHoras && <p role="alert" className="mt-3 text-sm font-bold text-rose-600 dark:text-rose-400">{errorHoras}</p>}
          <button
            type="submit"
            className={`mt-4 min-h-12 w-full rounded-xl px-4 text-sm font-bold text-white transition-colors ${
              horasGuardadas
                ? 'bg-emerald-600 shadow-md shadow-emerald-600/20 hover:bg-emerald-500'
                : 'bg-indigo-600 hover:bg-indigo-500'
            }`}
          >
            {horasGuardadas ? '¡Horas guardadas!' : 'Guardar horas'}
          </button>
        </form>

        <section aria-labelledby="diario-personal-titulo">
          <button
            type="button"
            aria-expanded={diarioAbierto}
            aria-controls="contenido-diario-personal"
            onClick={() => setDiarioAbierto((abierto) => !abierto)}
            className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950/60 dark:hover:bg-slate-800"
          >
            <span>
              <span id="diario-personal-titulo" className="block text-base font-black text-slate-900 dark:text-slate-100">
                Diario personal
              </span>
              <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                {notas.length} {notas.length === 1 ? 'notita' : 'notitas'} · Toca para {diarioAbierto ? 'comprimir' : 'abrir'}
              </span>
            </span>
            <ChevronDown size={20} className={`shrink-0 text-slate-500 transition-transform ${diarioAbierto ? 'rotate-180' : ''}`} />
          </button>

          <div id="contenido-diario-personal" className="mt-4" hidden={!diarioAbierto}>
            <div className="mb-3">
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Guarda varias notas de estudios o revisitas. Son informativas y no se suman al contador de estudios.
              </p>
            </div>

            <form onSubmit={guardarNota} className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                Tipo
                <select
                  value={tipoNota}
                  onChange={(evento) => setTipoNota(evento.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="estudio">Estudio</option>
                  <option value="revisita">Revisita</option>
                  <option value="nota">Nota personal</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                Título o nombre (opcional)
                <input
                  type="text"
                  value={tituloNota}
                  maxLength="120"
                  onChange={(evento) => setTituloNota(evento.target.value)}
                  placeholder="Por ejemplo, nombre o tema"
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                />
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                Nota
                <textarea
                  value={textoNota}
                  onChange={(evento) => setTextoNota(evento.target.value)}
                  rows="3"
                  maxLength="2000"
                  placeholder="Anota algo que quieras recordar..."
                  className="mt-1 w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                />
              </label>

              <fieldset>
                <legend className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">Color de la notita</legend>
                <div className="flex flex-wrap gap-2">
                  {COLORES_NOTA.map((color) => (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => setColorNota(color.id)}
                      aria-label={`Color ${color.nombre}`}
                      aria-pressed={colorNota === color.id}
                      className={`h-9 w-9 rounded-full border-2 ${color.muestra} ${colorNota === color.id ? 'border-slate-800 ring-2 ring-indigo-400 ring-offset-2 dark:border-white dark:ring-offset-slate-950' : 'border-transparent'}`}
                    />
                  ))}
                </div>
              </fieldset>

              {errorDiario && <p role="alert" className="text-sm font-bold text-rose-600 dark:text-rose-400">{errorDiario}</p>}
              <div className="flex gap-2">
                {notaEditando && (
                  <button
                    type="button"
                    onClick={limpiarFormularioNota}
                    className="min-h-11 flex-1 rounded-xl border border-slate-200 px-3 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancelar edición
                  </button>
                )}
                <button
                  type="submit"
                  className="min-h-11 flex-1 rounded-xl bg-indigo-600 px-3 text-sm font-bold text-white hover:bg-indigo-500"
                >
                  {notaEditando ? 'Guardar cambios' : 'Guardar nota'}
                </button>
              </div>
            </form>

            {notas.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Aún no hay notas para este día.
              </p>
            ) : (
              <div className="space-y-2">
                {notas.map((nota) => {
                  const color = COLORES_NOTA.find((opcion) => opcion.id === nota.color) || COLORES_NOTA[0];
                  const expandida = notaExpandida === nota.id;
                  const tipo = TIPOS_NOTA.includes(nota.tipo) ? nota.tipo : 'nota';
                  const etiquetaTipo = tipo === 'estudio' ? 'Estudio' : tipo === 'revisita' ? 'Revisita' : 'Nota personal';

                  return (
                    <article key={nota.id} className={`overflow-hidden rounded-xl border ${color.tarjeta}`}>
                      <button
                        type="button"
                        aria-expanded={expandida}
                        onClick={() => setNotaExpandida(expandida ? null : nota.id)}
                        className={`flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left ${color.texto}`}
                      >
                        <span className="min-w-0">
                          <span className="block text-[10px] font-black uppercase tracking-wide opacity-70">{etiquetaTipo}</span>
                          <span className="block truncate text-sm font-bold">
                            {nota.titulo || nota.texto || etiquetaTipo}
                          </span>
                        </span>
                        <ChevronDown size={18} className={`shrink-0 transition-transform ${expandida ? 'rotate-180' : ''}`} />
                      </button>
                      {expandida && (
                        <div className={`border-t border-current/15 px-4 py-3 ${color.texto}`}>
                          <p className="whitespace-pre-wrap break-words text-sm">
                            {nota.texto || <span className="italic opacity-70">Sin nota adicional.</span>}
                          </p>
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => eliminarNota(nota.id)}
                              className="flex min-h-10 items-center gap-1.5 rounded-lg bg-white/70 px-3 text-xs font-bold text-rose-700 hover:bg-white dark:bg-black/20 dark:text-rose-300 dark:hover:bg-black/30"
                            >
                              <Trash2 size={14} /> Eliminar
                            </button>
                            <button
                              type="button"
                              onClick={() => editarNota(nota)}
                              className="flex min-h-10 items-center gap-1.5 rounded-lg bg-white/70 px-3 text-xs font-bold hover:bg-white dark:bg-black/20 dark:hover:bg-black/30"
                            >
                              <Pencil size={14} /> Editar
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <button
          type="button"
          onClick={alCerrar}
          className="mt-5 min-h-12 w-full rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Cerrar
        </button>
      </section>
    </div>,
    document.body
  );
}
