// src/hooks/modulos/useGestorProgreso.js
import { useState, useEffect, useRef } from 'react';
import localforage from 'localforage';
import { LISTA_ANIMALES } from '../../utilidades/animalitos';

// Configuración de la base de datos local
localforage.config({
  name: 'PredicaMap',
  storeName: 'progreso_db'
});

const COLORES_DIARIO = [
  'amarillo', 'rosa', 'verde', 'azul', 'lila',
  'naranja', 'rojo', 'turquesa', 'gris', 'cafe', 'lima'
];
const TIPOS_DIARIO = ['estudio', 'revisita', 'nota'];

const esFechaRegistroValida = (fecha) => {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const [año, mes, dia] = fecha.split('-').map(Number);
  const fechaParseada = new Date(año, mes - 1, dia);
  return fechaParseada.getFullYear() === año
    && fechaParseada.getMonth() === mes - 1
    && fechaParseada.getDate() === dia;
};

export default function useGestorProgreso() {
  const [datosProgreso, setDatosProgreso] = useState({
    metaMensual: '',
    metaAnual: '',
    horasAcumuladasPrevias: 0, 
    registrosDiarios: {},
    mesesPremiados: [] // ★ NUEVO: Arreglo para guardar los meses que ya dieron premio
  });
  const [cargando, setCargando] = useState(true);
  const soyElEmisor = useRef(false);

  // 1. CARGAR DATOS AL INICIAR
  useEffect(() => {
    const cargarProgreso = async () => {
      try {
        let guardado = await localforage.getItem('predicamap_progreso');
        
        if (!guardado) {
          const guardadoViejo = localStorage.getItem('predicamap_progreso');
          if (guardadoViejo) {
            guardado = JSON.parse(guardadoViejo);
            await localforage.setItem('predicamap_progreso', guardado); 
          }
        }

        if (guardado) {
          // Aseguramos que el arreglo de premios exista para evitar errores con cuentas viejas
          if (!guardado.mesesPremiados) guardado.mesesPremiados = [];
          setDatosProgreso(guardado);
        }
      } catch (error) {
        console.error("Error al leer progreso:", error);
      } finally {
        setCargando(false);
      }
    };
    
    cargarProgreso();

    const sincronizarProgreso = (e) => {
      setDatosProgreso(e.detail);
    };
    window.addEventListener('progreso_actualizado', sincronizarProgreso);
    return () => window.removeEventListener('progreso_actualizado', sincronizarProgreso);
  }, []);

  // 2. GUARDAR DATOS EN INDEXEDDB CUANDO CAMBIAN
  useEffect(() => {
    if (soyElEmisor.current && !cargando) {
      localforage.setItem('predicamap_progreso', datosProgreso).catch(console.error);
      window.dispatchEvent(new CustomEvent('progreso_actualizado', { detail: datosProgreso }));
      soyElEmisor.current = false;
    }
  }, [datosProgreso, cargando]);

  const obtenerFechaHoyLocal = () => {
    const fecha = new Date();
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const calcularDiasHastaAgosto = () => {
    const hoy = new Date();
    let añoFin = hoy.getFullYear();
    if (hoy.getMonth() >= 8) añoFin += 1;
    const fechaFin = new Date(añoFin, 7, 31); 
    const diffTiempo = fechaFin.getTime() - hoy.getTime();
    const diffDias = Math.ceil(diffTiempo / (1000 * 60 * 60 * 24));
    return diffDias > 0 ? diffDias : 1; 
  };

  const calcularMesesRestantes = () => {
    const hoy = new Date();
    const mesActual = hoy.getMonth(); 
    const meses = mesActual >= 8 ? 12 - (mesActual - 8) : 8 - mesActual;
    return meses > 0 ? meses : 1;
  };

  const obtenerHorasTotalesAñoServicio = () => {
    const hoy = new Date();
    const añoActual = hoy.getFullYear();
    const inicioAño = hoy.getMonth() >= 8 ? new Date(añoActual, 8, 1) : new Date(añoActual - 1, 8, 1);

    let total = 0;
    for (const [fechaStr, datos] of Object.entries(datosProgreso.registrosDiarios)) {
      if (new Date(fechaStr) >= inicioAño) {
        total += datos.horas || 0;
      }
    }
    return total + (datosProgreso.horasAcumuladasPrevias || 0);
  };

  const calcularHorasMesActual = () => {
    const prefijoMesActual = obtenerFechaHoyLocal().substring(0, 7); 
    let total = 0;
    for (const [fecha, datos] of Object.entries(datosProgreso.registrosDiarios)) {
      if (fecha.startsWith(prefijoMesActual)) {
        total += datos.horas || 0;
      }
    }
    return total;
  };

  const calcularEstudiosMesActual = () => {
    const prefijoMesActual = obtenerFechaHoyLocal().substring(0, 7);
    let maxEstudios = 0;
    for (const [fecha, datos] of Object.entries(datosProgreso.registrosDiarios)) {
      if (fecha.startsWith(prefijoMesActual) && datos.estudios > maxEstudios) {
        maxEstudios = datos.estudios;
      }
    }
    return maxEstudios;
  };

  // ★ LÓGICA AUTOMÁTICA DE DESBLOQUEO DE ANIMALITOS
  useEffect(() => {
    if (cargando) return;

    const horasMes = calcularHorasMesActual();
    const metaMes = parseFloat(datosProgreso.metaMensual);

    const limiteAnimales = LISTA_ANIMALES?.length || 16;
    if (metaMes > 0 && horasMes >= metaMes && (datosProgreso.mesesPremiados?.length || 0) < limiteAnimales) {
      const fecha = new Date();
      // Creamos una firma única para este mes (ej: "2026-8")
      const mesActualClave = `${fecha.getFullYear()}-${fecha.getMonth()}`;

      // Si este mes exacto no está en la lista de premiados, lo agregamos
      if (!datosProgreso.mesesPremiados.includes(mesActualClave)) {
        soyElEmisor.current = true; // Forzamos a que se guarde en IndexedDB
        setDatosProgreso(prev => ({
          ...prev,
          mesesPremiados: [...(prev.mesesPremiados || []), mesActualClave]
        }));
      }
    }
  }, [datosProgreso.registrosDiarios, datosProgreso.metaMensual, cargando]);


  // NUEVA FUNCIÓN PARA ESTABLECER HORAS EXACTAS (EDICIÓN Y GUARDADO EXPLÍCITO)
  const setHorasExactasHoy = (totalHoras) => {
    const minutosTotales = Math.min(24 * 60, Math.max(0, Math.round(Number(totalHoras) * 60)));
    soyElEmisor.current = true;
    setDatosProgreso(prev => {
      const hoy = obtenerFechaHoyLocal();
      const registroHoy = prev.registrosDiarios[hoy] || { horas: 0, estudios: 0 };
      
      return {
        ...prev,
        registrosDiarios: {
          ...prev.registrosDiarios,
          [hoy]: { ...registroHoy, horas: minutosTotales / 60 }
        }
      };
    });
  };

  const actualizarHorasDia = (fecha, totalHoras) => {
    const fechaValida = esFechaRegistroValida(fecha);
    const horasValidas = Number.isFinite(totalHoras) && totalHoras >= 0 && totalHoras <= 24;

    if (!fechaValida || !horasValidas) return false;

    soyElEmisor.current = true;
    setDatosProgreso(prev => {
      const registroExistente = prev.registrosDiarios[fecha] || { horas: 0, estudios: 0 };
      return {
        ...prev,
        registrosDiarios: {
          ...prev.registrosDiarios,
          [fecha]: {
            ...registroExistente,
            horas: Math.round(totalHoras * 60) / 60
          }
        }
      };
    });
    return true;
  };

  const actualizarDiarioPersonal = (fecha, notas) => {
    if (!esFechaRegistroValida(fecha) || !Array.isArray(notas)) return false;

    const ids = new Set();
    const notasValidas = notas.every((nota) => {
      if (!nota || typeof nota.id !== 'string' || ids.has(nota.id)
        || !TIPOS_DIARIO.includes(nota.tipo)
        || typeof nota.titulo !== 'string' || nota.titulo.length > 120
        || typeof nota.texto !== 'string' || nota.texto.length > 2000
        || !COLORES_DIARIO.includes(nota.color)) {
        return false;
      }
      ids.add(nota.id);
      return true;
    });

    if (!notasValidas) return false;

    soyElEmisor.current = true;
    setDatosProgreso(prev => {
      const registroExistente = prev.registrosDiarios[fecha] || { horas: 0, estudios: 0 };
      return {
        ...prev,
        registrosDiarios: {
          ...prev.registrosDiarios,
          [fecha]: {
            ...registroExistente,
            diarioPersonal: notas
          }
        }
      };
    });
    return true;
  };

  const agregarMinutosHoy = (minutosAdicionales) => {
    if (!Number.isInteger(minutosAdicionales) || minutosAdicionales <= 0) return false;

    const hoy = obtenerFechaHoyLocal();
    const registroHoy = datosProgreso.registrosDiarios[hoy] || { horas: 0, estudios: 0 };
    const minutosGuardados = Math.round((registroHoy.horas || 0) * 60);
    if (minutosGuardados + minutosAdicionales > 24 * 60) return false;

    soyElEmisor.current = true;
    setDatosProgreso(prev => {
      const registroActual = prev.registrosDiarios[hoy] || { horas: 0, estudios: 0 };
      const totalMinutos = Math.round((registroActual.horas || 0) * 60) + minutosAdicionales;
      if (totalMinutos > 24 * 60) return prev;

      return {
        ...prev,
        registrosDiarios: {
          ...prev.registrosDiarios,
          [hoy]: { ...registroActual, horas: totalMinutos / 60 }
        }
      };
    });
    return true;
  };

  const setEstudiosHoy = (cantidad) => {
    soyElEmisor.current = true;
    setDatosProgreso(prev => {
      const hoy = obtenerFechaHoyLocal();
      const registroHoy = prev.registrosDiarios[hoy] || { horas: 0, estudios: 0 };
      return {
        ...prev,
        registrosDiarios: {
          ...prev.registrosDiarios,
          [hoy]: { ...registroHoy, estudios: Math.max(0, cantidad) }
        }
      };
    });
  };

  const actualizarMetas = (nuevasMetas) => {
    soyElEmisor.current = true;
    setDatosProgreso(prev => ({ ...prev, ...nuevasMetas }));
  };

  const exportarProgreso = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(datosProgreso));
    const a = document.createElement('a');
    a.setAttribute("href", dataStr);
    a.setAttribute("download", `PredicaMap_Progreso_${obtenerFechaHoyLocal()}.json`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const importarProgreso = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target.result);
        if (json.registrosDiarios) {
          soyElEmisor.current = true;
          // Adaptación para backups viejos que no tenían animales
          if (!json.mesesPremiados) json.mesesPremiados = [];
          setDatosProgreso(json);
          alert("¡Tu progreso ha sido restaurado con éxito!");
        } else {
          alert("El archivo no tiene el formato correcto.");
        }
      } catch (error) {
        alert("Ocurrió un error al leer el archivo.");
      }
    };
    reader.readAsText(file);
    event.target.value = ''; 
  };

  // ★ Determinamos qué animales mostrar según cuántos meses ha ganado
  const cantidadDesbloqueados = datosProgreso.mesesPremiados?.length || 0;
  const animalesDesbloqueados = LISTA_ANIMALES ? LISTA_ANIMALES.slice(0, cantidadDesbloqueados) : [];

  return {
    ...datosProgreso,
    cargandoProgreso: cargando,
    horasMesActual: calcularHorasMesActual(),
    estudiosMesActual: calcularEstudiosMesActual(),
    horasTotalesAño: obtenerHorasTotalesAñoServicio(),
    diasHastaAgosto: calcularDiasHastaAgosto(),
    mesesRestantes: calcularMesesRestantes(),
    setHorasExactasHoy, 
    actualizarHorasDia,
    actualizarDiarioPersonal,
    agregarMinutosHoy,
    setEstudiosHoy,
    actualizarMetas,
    fechaHoyStr: obtenerFechaHoyLocal(),
    exportarProgreso, 
    importarProgreso,
    animalesDesbloqueados // ★ Exportamos el arreglo de animalitos logrados
  };
}