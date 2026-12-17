// src/componentes/menu-lateral/SeccionMiProgreso.jsx
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, AlertCircle, Download, Upload, ChevronLeft, Info, FileText, X } from 'lucide-react';
import useGestorProgreso from '../../hooks/modulos/useGestorProgreso';
import { TOTAL_ANIMALES_ARCA } from '../../utilidades/animalitos';
import VentanaFlotante from '../VentanaFlotante';
import VentanaDetalleDiaProgreso from './VentanaDetalleDiaProgreso';

const textosMotivacionales = {
  inicio: [
    { cita: "Salmo 34:8", texto: "Prueben y vean que Jehová es bueno; feliz el hombre que se refugia en él." },
    { cita: "Mateo 6:33", texto: "Sigan buscando primero el Reino y la justicia de Dios, y todas estas otras cosas les serán añadidas." }
  ],
  desarrollo: [
    { cita: "Filipenses 4:13", texto: "Para todas las cosas tengo las fuerzas gracias a aquel que me da poder." },
    { cita: "Gálatas 6:9", texto: "Así que no nos rindamos de hacer lo que está bien, porque a su debido tiempo cosecharemos si no nos cansamos." }
  ],
  cierre: [
    { cita: "Isaías 40:29", texto: "Él le da poder al cansado y plena fuerza al que no tiene energías..." },
    { cita: "1 Corintios 15:58", texto: "Manténganse firmes, inamovibles, sabiendo que su labor relacionada con el Señor no es en vano." }
  ],
  logrado: [
    { cita: "Proverbios 10:22", texto: "La bendición de Jehová es la que enriquece, y con ella él no trae ningún dolor." },
    { cita: "Mateo 22:37-39", texto: "Tienes que amar a Jehová tu Dios con todo tu corazón... es la máxima expresión de amor." }
  ]
};

const formatearTiempoTexto = (horasDecimales) => {
  if (horasDecimales <= 0) return "0:00 hrs";
  const horas = Math.floor(horasDecimales);
  const minutos = Math.round((horasDecimales - horas) * 60);
  return `${horas}:${minutos.toString().padStart(2, '0')} hrs`;
};

// ★ AÑADIMOS "alAbrirArca" A LAS PROPS
export default function SeccionMiProgreso({ perfilUsuario, acordeonActivo, alternarAcordeon, alAbrirArca }) {
  const {
    metaMensual, metaAnual, registrosDiarios, horasTotalesAño, diasHastaAgosto,
    horasMesActual, estudiosMesActual, horasAcumuladasPrevias,
    setHorasExactasHoy, actualizarHorasDia, actualizarDiarioPersonal,
    agregarMinutosHoy, setEstudiosHoy, actualizarMetas, fechaHoyStr,
    exportarProgreso, importarProgreso, animalesDesbloqueados // ★ EXTRAEMOS LOS ANIMALITOS
  } = useGestorProgreso();

  const [textoActual, setTextoActual] = useState(textosMotivacionales.inicio[0]);
  const esPrecursor = perfilUsuario?.rol === 'Precursor' || perfilUsuario?.rol === 'Precursor Especial';
  
  const [mesVisual, setMesVisual] = useState(new Date()); 
  const [fechaDetalleDia, setFechaDetalleDia] = useState(null);
  const refFileInput = useRef(null);

  // ESTADOS PARA EDICIÓN Y GUARDADO
  const horasHoy = registrosDiarios[fechaHoyStr]?.horas || 0;
  const [horasBorrador, setHorasBorrador] = useState('');
  const [minutosBorrador, setMinutosBorrador] = useState('');
  const [mostrarExito, setMostrarExito] = useState(false);
  const [modoEdicionTiempo, setModoEdicionTiempo] = useState(false);
  const [mostrarAyudaTiempo, setMostrarAyudaTiempo] = useState(false);
  const [errorTiempo, setErrorTiempo] = useState('');
  const minutosRegistradosHoy = Math.round(horasHoy * 60);
  const horasCapturadas = horasBorrador === '' ? 0 : Number(horasBorrador);
  const minutosCapturados = minutosBorrador === '' ? 0 : Number(minutosBorrador);

  const fechaActual = new Date();
  const diaActual = fechaActual.getDate();
  const ultimoDiaDelMes = new Date(fechaActual.getFullYear(), fechaActual.getMonth() + 1, 0).getDate();
  const esUltimoDia = diaActual === ultimoDiaDelMes;
  const esPrimerosDias = diaActual >= 1 && diaActual <= 3;
  const mostrarAvisoInforme = esUltimoDia || esPrimerosDias;

  const tieneMetaAnual = metaAnual && metaAnual > 0;
  const tieneMetaMensual = metaMensual && metaMensual > 0;

  const horasRestantesAnuales = tieneMetaAnual ? Math.max(0, metaAnual - horasTotalesAño) : 0;
  const metaDiariaSugerida = tieneMetaAnual && diasHastaAgosto > 0 ? horasRestantesAnuales / diasHastaAgosto : 0;
  const mesesRestantesDecimal = diasHastaAgosto / 30.416;
  const metaMensualSugerida = tieneMetaAnual && mesesRestantesDecimal > 0 
    ? Math.ceil(metaDiariaSugerida * 30.416) 
    : 0;
  const metaMensualUI = tieneMetaAnual ? metaMensualSugerida : (metaMensual || 1);
  const progresoReal = (horasMesActual / metaMensualUI) * 100;
  const progresoPorcentaje = Math.min(progresoReal, 100);

  const estaAbierta = acordeonActivo === 'progreso';
  const cerrarProgreso = () => {
    setMostrarAyudaTiempo(false);
    setFechaDetalleDia(null);
    alternarAcordeon('progreso');
  };

  // El modo de edición carga el total del día; el modo normal empieza una nueva sesión.
  useEffect(() => {
    if (estaAbierta && !modoEdicionTiempo) {
      setHorasBorrador('');
      setMinutosBorrador('');
      setErrorTiempo('');
    }
  }, [estaAbierta, modoEdicionTiempo]);

  useEffect(() => {
    if (!mostrarAyudaTiempo) return undefined;

    const manejarEscape = (evento) => {
      if (evento.key === 'Escape') setMostrarAyudaTiempo(false);
    };

    window.addEventListener('keydown', manejarEscape);
    return () => window.removeEventListener('keydown', manejarEscape);
  }, [mostrarAyudaTiempo]);

  useEffect(() => {
    let categoria = 'inicio';
    if (progresoReal >= 100) categoria = 'logrado';
    else if (progresoReal >= 75) categoria = 'cierre';
    else if (progresoReal >= 30) categoria = 'desarrollo';

    const opciones = textosMotivacionales[categoria];
    const textoAleatorio = opciones[Math.floor(Math.random() * opciones.length)];
    setTextoActual(textoAleatorio);
  }, [progresoReal]);

  const obtenerDiasDelMesUI = () => {
    const año = mesVisual.getFullYear();
    const mes = mesVisual.getMonth();
    const diasEnMes = new Date(año, mes + 1, 0).getDate();
    const primerDia = new Date(año, mes, 1).getDay(); 
    
    const diasArray = Array(primerDia).fill(null); 
    for (let i = 1; i <= diasEnMes; i++) {
      const fechaStr = `${año}-${String(mes + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      diasArray.push({ dia: i, fechaStr });
    }
    return diasArray;
  };
  const diasCalendario = obtenerDiasDelMesUI();
  const nombreMesVisual = mesVisual.toLocaleString('es-ES', { month: 'long', year: 'numeric' });

  const manejarCambioInput = (e, campo) => {
    const valor = e.target.value;
    actualizarMetas({ [campo]: valor === '' ? '' : Number(valor) });
  };

  const manejarGuardar = () => {
    if (!Number.isInteger(horasCapturadas) || !Number.isInteger(minutosCapturados)
      || horasCapturadas < 0 || horasCapturadas > 24 || minutosCapturados < 0 || minutosCapturados > 59) {
      setErrorTiempo('Ingresa horas enteras y minutos entre 0 y 59.');
      return;
    }

    const totalMinutosCapturados = horasCapturadas * 60 + minutosCapturados;
    if (modoEdicionTiempo) {
      if (totalMinutosCapturados > 24 * 60) {
        setErrorTiempo('El total diario no puede superar 24 horas.');
        return;
      }
      setHorasExactasHoy(totalMinutosCapturados / 60);
      setModoEdicionTiempo(false);
    } else {
      if (totalMinutosCapturados === 0) {
        setErrorTiempo('Ingresa al menos un minuto para guardar.');
        return;
      }
      if (!agregarMinutosHoy(totalMinutosCapturados)) {
        setErrorTiempo('El tiempo acumulado del día no puede superar 24 horas.');
        return;
      }
    }

    setHorasBorrador('');
    setMinutosBorrador('');
    setErrorTiempo('');
    setMostrarExito(true);
    setTimeout(() => setMostrarExito(false), 2000);
  };

  const manejarEdicionTiempo = () => {
    if (modoEdicionTiempo) {
      setModoEdicionTiempo(false);
      return;
    }

    setHorasBorrador(String(Math.floor(minutosRegistradosHoy / 60)));
    setMinutosBorrador(String(minutosRegistradosHoy % 60));
    setErrorTiempo('');
    setModoEdicionTiempo(true);
  };

  const renderizarIcono = () => {
    if (progresoReal > 100) return <span className="text-3xl drop-shadow-md animate-bounce">🎉</span>;
    if (progresoReal === 100) return <span className="text-3xl drop-shadow-sm">🎁</span>;
    if (progresoReal >= 60) return <span className="text-3xl drop-shadow-sm">🌸</span>;
    return <span className="text-3xl drop-shadow-sm">🌱</span>;
  };

  return (
    <div className="mb-2">
      <button 
        onClick={() => alternarAcordeon('progreso')} 
        className="w-full p-3 flex justify-between items-center rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 shadow-sm transition-colors"
      >
        <span className="font-bold text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2">
          <span className="text-base">🌟</span> Mi Progreso Mensual
        </span>
        <ChevronRight size={16} className="text-slate-400" />
      </button>

      <VentanaFlotante
        abierta={estaAbierta}
        alCerrar={cerrarProgreso}
        titulo="Mi Progreso Mensual"
      >
        <div className="flex flex-col h-full">
          <div className="bg-amber-50 dark:bg-amber-900/20 px-4 py-3 border-b border-amber-100 dark:border-amber-900/50 flex items-start gap-2 shrink-0">
            <Info size={16} className="text-amber-600 dark:text-amber-500 mt-0.5 shrink-0" />
            <p className="text-xs font-bold text-amber-800 dark:text-amber-400 uppercase leading-snug">
              Tu progreso solo vive en tu dispositivo, no se muestra a los demás.
            </p>
          </div>
          
          <div className="p-4 space-y-5 animate-slide-up">
            
            {mostrarAvisoInforme && (
              <div className={`p-4 rounded-2xl border flex items-center gap-3 shadow-sm ${esUltimoDia ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/30 dark:border-indigo-800' : 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/30 dark:border-emerald-800'}`}>
                <div className={`p-2 rounded-full shrink-0 ${esUltimoDia ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400'}`}>
                  <FileText size={20} />
                </div>
                <div className="flex flex-col">
                  <span className={`text-xs font-black uppercase tracking-wide ${esUltimoDia ? 'text-indigo-700 dark:text-indigo-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                    {esUltimoDia ? '¡Excelente mes!' : '¡Aviso de informe!'}
                  </span>
                  <span className={`text-xs font-medium leading-tight mt-0.5 ${esUltimoDia ? 'text-indigo-600 dark:text-indigo-300' : 'text-emerald-600 dark:text-emerald-300'}`}>
                    {esUltimoDia 
                      ? 'Has hecho un gran esfuerzo. No olvides preparar tu informe para entregarlo pronto.' 
                      : '¡Nuevo mes, nuevas metas! ¿Ya entregaste tu informe del mes pasado?'}
                  </span>
                </div>
              </div>
            )}
            
            <div className={`p-4 rounded-2xl border ${esPrecursor ? 'bg-gradient-to-br from-amber-50 to-yellow-100 border-amber-300 dark:from-amber-900/30 dark:to-yellow-700/20 dark:border-amber-600' : 'bg-white border-slate-200 dark:bg-slate-950 dark:border-slate-800'}`}>
              <div className="flex items-center gap-4">
                <div className="shrink-0">
                  {renderizarIcono()}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 italic mb-1.5 leading-tight">"{textoActual.texto}"</p>
                  <p className="text-xs font-bold text-slate-500">— {textoActual.cita}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-950 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              {esPrecursor && (
                <div className="absolute top-0 right-0 bg-amber-400 text-amber-950 text-[10px] font-black uppercase px-3 py-1 rounded-bl-xl shadow-md flex items-center gap-1">🏅 Precursor</div>
              )}

              <div className="flex items-end justify-between mb-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400"><span className="text-lg">⏱️</span> <span className="text-sm font-bold">Avance de Horas</span></div>
                <div className="text-3xl font-black text-indigo-600 dark:text-indigo-400">
                  {formatearTiempoTexto(horasMesActual)} <span className="text-sm text-slate-400 font-medium">/ {metaMensualUI} hrs</span>
                </div>
              </div>

              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-4 mb-6 overflow-hidden border border-slate-200 dark:border-slate-700">
                <div className={`h-full transition-all duration-1000 ease-out ${esPrecursor ? 'bg-gradient-to-r from-amber-400 to-yellow-500' : 'bg-gradient-to-r from-indigo-500 to-purple-500'}`} style={{ width: `${progresoPorcentaje}%` }} />
              </div>

              {/* CONTROLES PARA AÑADIR O CORREGIR EL TIEMPO DEL DÍA */}
              <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 mb-4 flex flex-col items-center">
                <div className="flex items-center justify-between w-full mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      {modoEdicionTiempo ? 'Editar total de hoy' : 'Añadir tiempo hoy'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMostrarAyudaTiempo(true)}
                      className="min-w-11 min-h-11 rounded-full border-2 border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-400 text-base font-black leading-none hover:bg-indigo-50 dark:hover:bg-indigo-900/40"
                      aria-label="Cómo funciona el registro de tiempo"
                      title="Cómo funciona el registro de tiempo"
                    >
                      ?
                    </button>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded-md">Máx 24h</span>
                </div>

                <div className="w-full flex flex-col items-stretch gap-3 mb-6">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Guardado hoy: <strong className="font-black">{formatearTiempoTexto(horasHoy)}</strong>
                  </span>
                  {minutosRegistradosHoy > 0 && (
                    <button
                      type="button"
                      onClick={manejarEdicionTiempo}
                      className="min-h-12 w-full rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-950 px-4 py-3 text-sm font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 active:scale-[0.99] transition"
                    >
                      {modoEdicionTiempo ? 'Cancelar edición' : 'Editar tiempo guardado de hoy'}
                    </button>
                  )}
                </div>
                
                <div className="flex items-center justify-center gap-5 w-full mb-5">
                  <button onClick={() => setHorasBorrador(String(Math.max(0, horasCapturadas - 1)))} aria-label="Restar una hora" className="w-14 h-14 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-black text-xl flex items-center justify-center hover:bg-slate-300 transition-colors">-</button>
                  
                  <div className="flex-1 text-center bg-white dark:bg-slate-950 py-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 leading-none">
                      {horasCapturadas}:{String(minutosCapturados).padStart(2, '0')} hrs
                    </div>
                  </div>
                  
                  <button onClick={() => setHorasBorrador(String(Math.min(24, horasCapturadas + 1)))} aria-label="Añadir una hora" className="w-14 h-14 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-black text-xl flex items-center justify-center hover:bg-slate-300 transition-colors">+</button>
                </div>

                <div className="grid grid-cols-2 gap-3 w-full mb-4">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Horas
                    <input
                      type="number"
                      min="0"
                      max="24"
                      step="1"
                      value={horasBorrador}
                      onChange={(e) => setHorasBorrador(e.target.value)}
                      className="mt-1 min-h-12 w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-base font-bold text-slate-700 dark:text-slate-200"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Minutos
                    <input
                      type="number"
                      min="0"
                      max="59"
                      step="1"
                      value={minutosBorrador}
                      onChange={(e) => setMinutosBorrador(e.target.value)}
                      className="mt-1 min-h-12 w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-base font-bold text-slate-700 dark:text-slate-200"
                    />
                  </label>
                </div>

                <div className="w-full bg-white dark:bg-slate-950 rounded-xl p-1.5 border border-slate-200 dark:border-slate-700 flex gap-1 mb-4">
                  {[
                    { valor: 0, label: '00m' },
                    { valor: 15, label: '15m' },
                    { valor: 30, label: '30m' },
                    { valor: 45, label: '45m' }
                  ].map((opcion) => {
                    const seleccionado = minutosCapturados === opcion.valor;
                    return (
                      <button
                        key={opcion.label}
                        onClick={() => setMinutosBorrador(String(opcion.valor))}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${seleccionado ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'}`}
                      >
                        {opcion.label}
                      </button>
                    );
                  })}
                </div>

                {errorTiempo && <p role="alert" className="w-full mb-3 text-xs font-bold text-rose-600 dark:text-rose-400">{errorTiempo}</p>}

                <button 
                  onClick={manejarGuardar}
                  className={`w-full py-3 rounded-xl font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 ${mostrarExito ? 'bg-emerald-500 hover:bg-emerald-400 shadow-emerald-500/30' : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30 active:scale-95'}`}
                >
                  {mostrarExito ? '¡Guardado! ✅' : modoEdicionTiempo ? '💾 Guardar corrección' : '💾 Añadir al registro de hoy'}
                </button>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center w-full">
                <span className="text-xs font-bold text-slate-500 mb-3 uppercase tracking-wider">Estudios en el mes</span>
                <div className="flex items-center gap-8 mb-1">
                  <button onClick={() => setEstudiosHoy(estudiosMesActual - 1)} className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-black text-xl flex items-center justify-center hover:bg-slate-300">-</button>
                  <div className="text-3xl font-black text-slate-700 dark:text-slate-200 flex items-center gap-3">📖 {estudiosMesActual}</div>
                  <button onClick={() => setEstudiosHoy(estudiosMesActual + 1)} className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 font-black text-xl flex items-center justify-center hover:bg-emerald-200">+</button>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span className="text-base">📅</span> Actividad Diaria
                </h4>
                <div className="flex items-center gap-2">
                  <button onClick={() => setMesVisual(new Date(mesVisual.getFullYear(), mesVisual.getMonth() - 1, 1))} className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-indigo-500"><ChevronLeft size={16}/></button>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 capitalize min-w-[85px] text-center">{nombreMesVisual}</span>
                  <button onClick={() => setMesVisual(new Date(mesVisual.getFullYear(), mesVisual.getMonth() + 1, 1))} className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-indigo-500"><ChevronRight size={16}/></button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center mb-2">
                {['D','L','M','M','J','V','S'].map((d,i)=><div key={i} className="text-xs font-bold text-slate-400">{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {diasCalendario.map((obj, index) => {
                  if (!obj) return <div key={index} className="h-12"></div>; 
                  const esHoy = obj.fechaStr === fechaHoyStr;
                  const registroDia = registrosDiarios[obj.fechaStr];
                  const horasEseDia = registroDia?.horas || 0;
                  const tieneActividad = horasEseDia > 0;
                  const agendaDia = registroDia?.agenda;
                  const tieneAgenda = Boolean(
                    registroDia?.diarioPersonal?.length
                    || (agendaDia?.tipoVisita && agendaDia.tipoVisita !== 'ninguna')
                    || agendaDia?.nota?.trim()
                  );
                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={obj.fechaStr > fechaHoyStr}
                      onClick={() => setFechaDetalleDia(obj.fechaStr)}
                      aria-label={`Abrir detalle del ${obj.dia} de ${nombreMesVisual}${tieneAgenda ? ', tiene notas en el diario personal' : ''}`}
                      title={obj.fechaStr > fechaHoyStr ? 'Aún no puedes registrar días futuros' : 'Ver o editar este día'}
                      className={`h-12 w-full flex flex-col items-center justify-center rounded-xl transition-colors disabled:cursor-not-allowed disabled:opacity-40
                      ${esHoy ? 'border-2 border-indigo-500 text-indigo-600 dark:text-indigo-400' : ''}
                      ${tieneActividad || tieneAgenda ? esPrecursor ? 'bg-amber-100 dark:bg-amber-900/50' : 'bg-indigo-100 dark:bg-indigo-900/50' : 'bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                    >
                      <span className={`text-xs font-bold ${tieneActividad ? (esPrecursor ? 'text-amber-700 dark:text-amber-400' : 'text-indigo-700 dark:text-indigo-300') : 'text-slate-500'}`}>{obj.dia}</span>
                      {tieneActividad && <span className={`text-[9px] leading-none mt-1 font-bold opacity-80 ${esPrecursor ? 'text-amber-700 dark:text-amber-400' : 'text-indigo-600 dark:text-indigo-400'}`}>{formatearTiempoTexto(horasEseDia)}</span>}
                      {tieneAgenda && !tieneActividad && <span aria-hidden="true" className="text-[9px] leading-none mt-1">📝</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
              <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300 flex items-center gap-2 mb-4"><span className="text-base">🎯</span> Ajustar Metas</h4>
              
              <div className="space-y-4">
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <label className="block text-xs font-bold text-slate-500 mb-2">
                    Meta Mensual {tieneMetaAnual && <span className="text-emerald-500 ml-2">(Sugerida: {metaMensualSugerida} hrs)</span>}
                  </label>
                  <input 
                    type="number" value={metaMensual === '' ? '' : metaMensual} onChange={(e) => manejarCambioInput(e, 'metaMensual')}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm focus:outline-none focus:border-indigo-500 font-bold text-slate-800 dark:text-slate-100 transition-colors mb-4" 
                  />

                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-2">Meta del Año de Servicio <span className="font-normal italic">(Opcional)</span></label>
                    <input 
                      type="number" value={metaAnual === '' ? '' : metaAnual} onChange={(e) => manejarCambioInput(e, 'metaAnual')}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm focus:outline-none focus:border-indigo-500 font-bold text-slate-800 dark:text-slate-100 transition-colors" 
                    />
                  </div>

                  {tieneMetaAnual && horasRestantesAnuales > 0 && (
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800/50 p-4 rounded-xl mt-4">
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {horasTotalesAño > 0 
                          ? `Tomando en cuenta las ${horasTotalesAño} horas que ya llevas, y que faltan ${diasHastaAgosto} días para el 31 de agosto, tendrías que hacer un promedio de `
                          : `Faltan exactamente ${diasHastaAgosto} días para el 31 de agosto. Para alcanzar tu meta tendrías que hacer un promedio de `}
                        <span className="font-black text-indigo-600 dark:text-indigo-400">{formatearTiempoTexto(metaDiariaSugerida)} al día</span>. Esto equivale a <span className="font-black text-emerald-600 dark:text-emerald-500">{metaMensualSugerida} horas al mes</span>.
                      </p>
                    </div>
                  )}
                  {tieneMetaAnual && horasRestantesAnuales === 0 && (
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 p-4 rounded-xl text-center mt-4">
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">¡Felicidades! Ya has completado tu meta anual.</p>
                    </div>
                  )}
                </div>

                <details className="pt-3 border-t border-slate-200 dark:border-slate-800 group">
                  <summary className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors cursor-pointer list-none flex items-center gap-2">
                    <span className="transform group-open:rotate-90 transition-transform">▸</span> ¿Empezaste a usar la app a mitad de año?
                  </summary>
                  <div className="mt-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-xl">
                    <label className="block text-xs font-bold text-slate-500 mb-2">Horas previas acumuladas</label>
                    <input type="number" value={horasAcumuladasPrevias === 0 ? '' : horasAcumuladasPrevias} onChange={(e) => manejarCambioInput(e, 'horasAcumuladasPrevias')} className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm focus:outline-none focus:border-indigo-500 font-bold text-slate-800 dark:text-slate-100 transition-colors" />
                  </div>
                </details>

                {alAbrirArca && tieneMetaMensual && (
                  <div className="mt-4 border-t border-slate-200 dark:border-slate-700 pt-5">
                    <button
                      type="button"
                      onClick={() => {
                        cerrarProgreso();
                        alAbrirArca();
                      }}
                      className="w-full relative overflow-hidden bg-gradient-to-r from-[#8b5a2b] to-[#6b421f] hover:brightness-110 active:scale-[0.99] text-white font-bold py-3 px-4 rounded-xl shadow-md border border-[#b07b48] flex items-center justify-between transition-all"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xl">⛵</span>
                        <span className="text-sm tracking-wide uppercase font-black">Entrar al Arca de Noé</span>
                      </div>
                      <div className="bg-black/30 px-2.5 py-1 rounded-md text-[11px] flex items-center gap-1.5 font-mono shadow-inner border border-amber-300/30 text-amber-200">
                        <span>🐾 {animalesDesbloqueados.length} / {TOTAL_ANIMALES_ARCA}</span>
                      </div>
                    </button>
                    <p className="text-center text-[10px] text-slate-500 dark:text-slate-400 mt-2 font-bold uppercase tracking-wider">
                      Entra al Arca para explorar o activar el modo de prueba
                    </p>
                  </div>
                )}
                
              </div>
            </div>

            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-2xl p-5">
              <div className="flex items-start gap-3 mb-4">
                <AlertCircle size={20} className="text-amber-500 mt-0.5 shrink-0" />
                <p className="text-xs font-medium text-amber-800 dark:text-amber-400 leading-relaxed">
                  <strong>Privacidad:</strong> Los datos de tu progreso se guardan <b>únicamente en tu dispositivo</b>. Si borras el caché de tu navegador o desinstalas la app, este progreso se perderá. Te recomendamos exportar tu información regularmente.
                </p>
              </div>
              <div className="flex gap-3">
                <button onClick={exportarProgreso} className="flex-1 bg-amber-200 hover:bg-amber-300 dark:bg-amber-800/50 dark:hover:bg-amber-700 text-amber-900 dark:text-amber-200 text-xs font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors">
                  <Download size={16} /> Exportar
                </button>
                <button onClick={() => refFileInput.current?.click()} className="flex-1 bg-amber-200 hover:bg-amber-300 dark:bg-amber-800/50 dark:hover:bg-amber-700 text-amber-900 dark:text-amber-200 text-xs font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors">
                  <Upload size={16} /> Importar
                </button>
                <input type="file" accept=".json" ref={refFileInput} onChange={importarProgreso} className="hidden" />
              </div>
            </div>

          </div>
        </div>
      </VentanaFlotante>
      {estaAbierta && fechaDetalleDia && (
        <VentanaDetalleDiaProgreso
          fecha={fechaDetalleDia}
          registro={registrosDiarios[fechaDetalleDia]}
          alCerrar={() => setFechaDetalleDia(null)}
          alGuardarHoras={actualizarHorasDia}
          alGuardarDiario={actualizarDiarioPersonal}
        />
      )}
      {estaAbierta && mostrarAyudaTiempo && createPortal(
        <div
          className="fixed inset-0 z-[6000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setMostrarAyudaTiempo(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="ayuda-registro-tiempo-titulo"
            className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xl sm:p-6"
            onClick={(evento) => evento.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="ayuda-registro-tiempo-titulo" className="text-lg font-black text-slate-900 dark:text-slate-100 sm:text-xl">
                Cómo registrar tu tiempo
              </h2>
              <button
                type="button"
                onClick={() => setMostrarAyudaTiempo(false)}
                className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                aria-label="Cerrar ayuda"
              >
                <X size={22} />
              </button>
            </div>
            <div className="space-y-4 text-base leading-relaxed text-slate-700 dark:text-slate-200">
              <p>Registra cada sesión indicando las horas y los minutos que hiciste. Al guardar, ese tiempo se <strong>suma a lo que ya llevas hoy</strong>.</p>
              <p>Si necesitas corregir el total del día, usa <strong>Editar tiempo guardado de hoy</strong>. Al guardar la corrección, reemplaza el total anterior en lugar de sumarse.</p>
              <p>Desde el calendario puedes consultar o corregir las horas de cualquier día pasado o actual. También puedes dejar una nota opcional sobre un estudio o revisita.</p>
              <p>Tu progreso se guarda únicamente en este dispositivo.</p>
            </div>
          </section>
        </div>,
        document.body
      )}
    </div>
  );
}