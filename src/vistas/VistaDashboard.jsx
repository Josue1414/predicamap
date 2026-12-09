// src/vistas/VistaDashboard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { BookmarkPlus } from 'lucide-react'; 

import CabeceraCongregacion from '../componentes/CabeceraCongregacion';
import VisorMapa from '../componentes/VisorMapa';
import MenuLateral from '../componentes/menu-lateral';
import ControlesTrazado from '../componentes/ControlesTrazado';
import MenuEdificio from '../componentes/MenuEdificio';
import MenuTerritorio from '../componentes/MenuTerritorio';
import VistaInformeServicio from '../componentes/VistaInformeServicio';

import ModalBienvenida from '../componentes/ModalBienvenida';
import { ModalFormularioTachuela, ModalInfoTachuela } from '../componentes/ModalTachuela';
import { ModalFormularioRevisita, ModalInfoLecturaRevisita } from '../componentes/ModalesRevisita';

import useMapa from '../hooks/useMapa';
import useGestorTachuelas from '../hooks/modulos/useGestorTachuelas';
import useMarcadoresPersonales from '../hooks/modulos/useMarcadoresPersonales';
import useGestorHistorial from '../hooks/modulos/useGestorHistorial';
import useBotonAtrasCelular from '../hooks/useBotonAtrasCelular';
import useGestorS13 from '../hooks/modulos/useGestorS13';
import CelebracionMeta from '../componentes/CelebracionMeta';

import VistaArca from '../componentes/VistaArca';
// ★ IMPORTAMOS EL TUTORIAL
import VistaTutorial from '../componentes/VistaTutorial';
import VistaCroquis from '../componentes/VistaCroquis';
import useGestorProgreso from '../hooks/modulos/useGestorProgreso';
import SeccionRegistroS13 from '../componentes/menu-lateral/SeccionRegistroS13';

import { useModoMapa, MODOS_MAPA } from '../context/ContextoModoMapa';
import { useAlertas } from '../context/ContextoAlertas'; 
import useEnfoqueCompartido from '../hooks/useEnfoqueCompartido';

const verificarConexionReal = async () => {
  if (!navigator.onLine) return false;
  try {
    await fetch('https://dns.google/resolve?name=google.com', { mode: 'no-cors', cache: 'no-store' });
    return true;
  } catch (error) {
    return false;
  }
};

export default function VistaDashboard() {
  const [modoOscuro, setModoOscuro] = useState(() => {
    return localStorage.getItem('pm_modo_oscuro') === 'true';
  });

  const [menuAbierto, setMenuAbierto] = useState(false);
  
  const [mostrandoArca, setMostrandoArca] = useState(false);
  const [mostrandoMinijuego, setMostrandoMinijuego] = useState(false); 
  const [mostrandoS13, setMostrandoS13] = useState(false);
  const [mostrandoInforme, setMostrandoInforme] = useState(false);
  // ★ NUEVO ESTADO PARA EL TUTORIAL
  const [mostrandoTutorial, setMostrandoTutorial] = useState(false);
  const [territorioCroquis, setTerritorioCroquis] = useState(null);
  
  const [nombreCongregacionUI, setNombreCongregacionUI] = useState('Cargando...');
  const [nombreNuevoSetup, setNombreNuevoSetup] = useState('');
  const [territorioSeleccionado, setTerritorioSeleccionado] = useState(null);

  const { animalesDesbloqueados } = useGestorProgreso();

  const { 
    enModoTachuela, 
    enModoRevisita, 
    cambiarModo, 
    limpiarModo,
    MODOS_MAPA
  } = useModoMapa();

  const {
    secciones, edificios, cargando,
    textoBusqueda, setTextoBusqueda, resultadosCiudades, buscarCiudadEnServidor, seleccionarCiudad,ciudadSeleccionada,
    coordenadasActuales, zoomActual, setZoomActual, setCoordenadasActuales,
    enModoTrazado, enModoEdificios, 
    setTipoEdificioSiembra, setEstadoEdificioSiembra,
    nombreNuevoTerritorio, setNombreNuevoTerritorio, colorNuevoTerritorio, setColorNuevoTerritorio, notasNuevoTerritorio, setNotasNuevoTerritorio,
    puntosTrazadoActual, manejarClickMapa, deshacerUltimoPunto, limpiarTrazadoCompleto, cancelarTrazadoYSalir,
    guardarNuevaSeccionEnBD, eliminarSeccionEnBD,
    edificioSeleccionado, setEdificioSeleccionado, notasEdificioTemp, setNotasEdificioTemp, cambiarEstadoEdificioTemp, guardarEdificioEnBD, eliminarEdificioEnBD, volarATerritorio,
    completarTerritorioEntero, cambiarEstadoTerritorioBD, mostrarCalles, setMostrarCalles, mostrarLugares, setMostrarLugares,
    perfilUsuario, usuariosEquipo, eliminarMiembroEquipo, crearLinkInvitacion, crearInvitacionNuevaCongregacion,
    listaCongregaciones, congregacionContextoId, alSeleccionarCongregacionContexto,
    congregacionActiva, guardarNombreCongregacionBD,
    asignarTerritorioEnBD, reiniciarTerritorioEnBD, actualizarNotasSeccionEnBD,
    eliminarCongregacionMasterBD, targetCongId, actualizarNombrePerfilBD, reordenarTerritorioEnBD,
    modoAhorro, reactivarTiempoReal, actualizarDetallesSeccionEnBD, estiloMapa, alCambiarEstiloMapa,
    actualizarPermisoMiembroBD, actualizarPermisoCongregacionBD,
    actualizarCroquisSeccionEnBD
  } = useMapa();

  const { tachuelas, agregarTachuelaBD, eliminarTachuelaBD, editarTachuelaBD } = useGestorTachuelas(targetCongId);
  const [tachuelaTemporal, setTachuelaTemporal] = useState(null);
  const [tachuelaLeida, setTachuelaLeida] = useState(null);
  const puedeCrearTachuela = perfilUsuario && ['Administrador Mayor', 'Administrador', 'Capitán'].includes(perfilUsuario.rol);

  const gestorRevisitas = useMarcadoresPersonales();
  const [marcadorRevisitaTemporal, setMarcadorRevisitaTemporal] = useState(null);
  const [revisitaEditando, setRevisitaEditando] = useState(null);
  const [revisitaLectura, setRevisitaLectura] = useState(null);
  const [revisitaExpandida, setRevisitaExpandida] = useState(null); 

  const { 
    logs, cargandoLogs, cargarLogs, registrarLog,
    pagina, totalPaginas, cambiarPagina 
  } = useGestorHistorial(targetCongId);

  const { registrarAsignacionS13, registrarInicioS13, registrarCompletadoS13 } = useGestorS13(targetCongId);

  const { mostrarConfirmacion, mostrarAlerta } = useAlertas();
  const puedeVerS13 = perfilUsuario?.rol === 'Administrador'
    || (perfilUsuario?.rol === 'Administrador Mayor' && Boolean(congregacionContextoId))
    || perfilUsuario?.permiso_s13 === true;

  const obtenerAsignadoS13 = (territorio) => {
    if (territorio.grupo_asignado) return `Grupo ${territorio.grupo_asignado}`;
    const usuarioAsignado = usuariosEquipo.find(usuario => usuario.id === territorio.asignado_a);
    return usuarioAsignado?.nombre || (perfilUsuario?.id === territorio.asignado_a ? perfilUsuario.nombre : 'Sin asignar');
  };

  const puedeEditarCroquis = perfilUsuario?.rol === 'Administrador' || perfilUsuario?.rol === 'Administrador Mayor';
  const territorioCroquisActivo = territorioCroquis
    ? (secciones.find(s => s.id === territorioCroquis.id) || territorioCroquis)
    : null;

  const manejarGuardarCroquis = async (idTerritorio, nuevaUrl) => {
    const tieneInternet = await verificarConexionReal();
    if (!tieneInternet) {
      mostrarAlerta("Sin conexión", "No se pudo actualizar el croquis porque no tienes internet.", "warning");
      return false;
    }

    try {
      const territorio = secciones.find(sec => sec.id === idTerritorio);
      await actualizarCroquisSeccionEnBD(idTerritorio, nuevaUrl);
      setTerritorioSeleccionado(prev => (prev && prev.id === idTerritorio ? { ...prev, croquis_url: nuevaUrl || null } : prev));

      if (perfilUsuario && territorio) {
        registrarLog(
          perfilUsuario.id,
          nuevaUrl ? 'Croquis Actualizado' : 'Croquis Eliminado',
          'territorio',
          nuevaUrl
            ? `Se actualizó el croquis del territorio "${territorio.nombre}".`
            : `Se eliminó el croquis del territorio "${territorio.nombre}".`
        );
      }
      return true;
    } catch (error) {
      mostrarAlerta("Error", error.message || "No se pudo guardar el croquis.", "danger");
      return false;
    }
  };

  const manejarCompletarTerritorio = async (id) => {
    const tieneInternet = await verificarConexionReal();
    if (!tieneInternet) {
      mostrarAlerta("Sin conexión", "No se pudo completar el territorio. Verifica que tengas saldo o datos para navegar.", "warning");
      return; 
    }

    try {
      const territorio = secciones.find(sec => sec.id === id);
      
      const completado = await completarTerritorioEntero(id);
      if (!completado) return;
      await registrarCompletadoS13(id); 
      
      if (perfilUsuario && territorio) {
        registrarLog(
          perfilUsuario.id, 
          'Territorio Completado', 
          'territorio', 
          `Se marcó el territorio "${territorio.nombre}" y todos sus elementos como completados.`
        );
      }
    } catch (error) {
      mostrarAlerta("Error", "Ocurrió un problema al comunicarse con el servidor.", "danger");
    }
  };

  const manejarReiniciarTerritorio = async (id) => {
    const tieneInternet = await verificarConexionReal();
    if (!tieneInternet) {
      mostrarAlerta("Sin conexión", "No se pudo reiniciar el territorio. Verifica que tengas saldo o datos para navegar.", "warning");
      return; 
    }

    try {
      const territorio = secciones.find(sec => sec.id === id);
      const reiniciado = await reiniciarTerritorioEnBD(id);
      if (!reiniciado || !territorio) return;

      await registrarInicioS13(id, territorio.nombre, obtenerAsignadoS13(territorio));
      
      if (perfilUsuario && territorio) {
        registrarLog(
          perfilUsuario.id, 
          'Territorio Reiniciado', 
          'territorio', 
          `Se reinició el territorio "${territorio.nombre}" a estado pendiente.`
        );
      }
    } catch (error) {
      mostrarAlerta("Error", "Ocurrió un problema al comunicarse con el servidor.", "danger");
    }
  };

  const manejarEliminarTerritorio = async (idSeccion) => {
    const tieneInternet = await verificarConexionReal();
    if (!tieneInternet) {
      mostrarAlerta("Sin conexión", "No se pudo eliminar el territorio porque no tienes internet por el momento.", "warning");
      return; 
    }

    try {
      const territorio = secciones.find(sec => sec.id === idSeccion);
      const eliminado = await eliminarSeccionEnBD(idSeccion);

      if (eliminado !== false && perfilUsuario && territorio) {
        registrarLog(
          perfilUsuario.id,
          'Territorio Eliminado',
          'territorio',
          `Se eliminó el territorio "${territorio.nombre}".`
        );
      }
    } catch (error) {
      mostrarAlerta("Error de conexión", "No se pudo eliminar el territorio. Verifica que tengas saldo o datos para navegar.", "danger");
    }
  };

  const manejarGuardarEdificio = async () => {
    const tieneInternet = await verificarConexionReal();
    if (!tieneInternet) {
      mostrarAlerta("Sin conexión", "No se pudieron hacer los cambios porque no tienes internet por el momento.", "warning");
      return; 
    }

    try {
      const datosEdificio = edificioSeleccionado;
      await guardarEdificioEnBD(); 

      if (datosEdificio) {
        const territorio = secciones.find(sec => sec.id === datosEdificio.seccion_id);
        if (perfilUsuario) {
          const nombreTerritorio = territorio ? territorio.nombre : 'Desconocido';
          const tipo = datosEdificio.tipo_edificio || 'casa';
          let tipoStr = 'Casa';
          let accion = 'Registro de Casa';

          if (tipo === 'calle') {
            tipoStr = 'calle';
            accion = 'Registro de Calle';
          } else if (tipo === 'edificio') {
            tipoStr = 'edificio';
            accion = 'Registro de Edificio';
          }

          let detalles = `En el territorio **${nombreTerritorio}**, se actualizó la ${tipoStr} **${datosEdificio.direccion || 'Sin dirección'}** a estado ${datosEdificio.estado || 'pendiente'}.`;

          if (datosEdificio.notas && datosEdificio.notas.trim() !== '') {
            detalles += `\n📝 Notas: ${datosEdificio.notas}`;
          }

          registrarLog(perfilUsuario.id, accion, 'casa', detalles);
        }

        if (territorio) {
          const casasTerritorio = edificios.filter(e => e.seccion_id === territorio.id && e.id !== datosEdificio.id);
          casasTerritorio.push(datosEdificio); 

          const casasValidas = casasTerritorio.filter(e => e.estado !== 'no_responde');
          const todasCompletas = casasValidas.length > 0 && casasValidas.every(e => e.estado === 'completado');

          if (todasCompletas && territorio.estado !== 'completado') {
            await cambiarEstadoTerritorioBD(territorio.id, 'completado');
            await registrarCompletadoS13(territorio.id);
            if (perfilUsuario) registrarLog(perfilUsuario.id, 'Territorio Completado Automáticamente', 'territorio', `El territorio "${territorio.nombre}" se marcó como completado tras finalizar todos sus puntos.`);
          } else if (!todasCompletas && territorio.estado === 'completado') {
            await cambiarEstadoTerritorioBD(territorio.id, 'pendiente');
            await registrarInicioS13(territorio.id, territorio.nombre, obtenerAsignadoS13(territorio));
            if (perfilUsuario) registrarLog(perfilUsuario.id, 'Territorio Abierto Automáticamente', 'territorio', `El territorio "${territorio.nombre}" pasó a pendiente por cambios en sus puntos.`);
          }
        }
      }
    } catch (error) {
      mostrarAlerta("Error de conexión", "No se pudo guardar el cambio. Verifica que tengas saldo o datos para navegar.", "danger");
    }
  };

  const manejarEliminarEdificio = async (idEdificio) => {
    const tieneInternet = await verificarConexionReal();
    if (!tieneInternet) {
      mostrarAlerta("Sin conexión", "No se pudo eliminar el registro porque no tienes internet por el momento.", "warning");
      return; 
    }

    try {
      const datosEdificio = edificioSeleccionado;
      const eliminado = await eliminarEdificioEnBD(idEdificio);

      if (eliminado && datosEdificio) {
        const territorio = secciones.find(sec => sec.id === datosEdificio.seccion_id);
        const nombreTerritorio = territorio ? territorio.nombre : 'Desconocido';

        const tipo = datosEdificio.tipo_edificio || 'casa';
        let tipoStr = 'Casa';
        let accion = 'Eliminación de Casa';

        if (tipo === 'calle') {
          tipoStr = 'calle';
          accion = 'Eliminación de Calle';
        } else if (tipo === 'edificio') {
          tipoStr = 'edificio';
          accion = 'Eliminación de Edificio';
        }

        if (perfilUsuario) registrarLog(perfilUsuario.id, accion, 'casa', `En el territorio **${nombreTerritorio}**, se eliminó la ${tipoStr} **${datosEdificio.direccion || 'Sin dirección'}**.`);

        if (territorio) {
          const casasTerritorio = edificios.filter(e => e.seccion_id === territorio.id && e.id !== idEdificio);
          const casasValidas = casasTerritorio.filter(e => e.estado !== 'no_responde');
          const todasCompletas = casasValidas.length > 0 && casasValidas.every(e => e.estado === 'completado');

          if (todasCompletas && territorio.estado !== 'completado') {
            await cambiarEstadoTerritorioBD(territorio.id, 'completado');
            await registrarCompletadoS13(territorio.id);
            if (perfilUsuario) registrarLog(perfilUsuario.id, 'Territorio Completado Automáticamente', 'territorio', `El territorio "${territorio.nombre}" se marcó como completado tras finalizar todos sus puntos.`);
          } else if (!todasCompletas && territorio.estado === 'completado') {
            await cambiarEstadoTerritorioBD(territorio.id, 'pendiente');
            await registrarInicioS13(territorio.id, territorio.nombre, obtenerAsignadoS13(territorio));
            if (perfilUsuario) registrarLog(perfilUsuario.id, 'Territorio Abierto Automáticamente', 'territorio', `El territorio "${territorio.nombre}" pasó a pendiente por cambios en sus puntos.`);
          }
        }
      }
    } catch (error) {
      mostrarAlerta("Error de conexión", "No se pudo eliminar. Verifica que tengas saldo o datos para navegar.", "danger");
    }
  };

  const manejarGuardarTachuela = async (datos) => {
    const tieneInternet = await verificarConexionReal();
    if (!tieneInternet) {
      mostrarAlerta("Sin conexión", "No se pudo guardar el aviso. Verifica que tengas saldo o datos para navegar.", "warning");
      return; 
    }
    
    try {
      await agregarTachuelaBD(tachuelaTemporal.lat, tachuelaTemporal.lng, datos.titulo, datos.notas, tachuelaTemporal.estilo);
      
      if (perfilUsuario) {
        let detalles = `Se fijó un nuevo aviso en el mapa con el título: "${datos.titulo}".`;
        if (datos.notas && datos.notas.trim() !== '') {
          detalles += `\n📝 Informe/Notas: ${datos.notas}`;
        }
        registrarLog(perfilUsuario.id, 'Nuevo Aviso Creado', 'tachuela', detalles);
      }
      setTachuelaTemporal(null);
      limpiarModo(); 
    } catch (error) {
      mostrarAlerta("Error de conexión", "No se pudo crear el aviso.", "danger");
    }
  };

  const manejarEliminarTachuela = async (id, titulo) => {
    const tieneInternet = await verificarConexionReal();
    if (!tieneInternet) {
      mostrarAlerta("Sin conexión", "No se pudo eliminar el aviso. Verifica que tengas saldo o datos para navegar.", "warning");
      return; 
    }

    try {
      await eliminarTachuelaBD(id);
      if (perfilUsuario) registrarLog(perfilUsuario.id, 'Aviso Eliminado', 'tachuela', `Se borró el aviso: "${titulo}".`);
      setTachuelaLeida(null);
    } catch (error) {
      mostrarAlerta("Error de conexión", "No se pudo eliminar el aviso.", "danger");
    }
  };

  const manejarEditarTachuela = async (id, datosActualizados) => {
    const tieneInternet = await verificarConexionReal();
    if (!tieneInternet) {
      mostrarAlerta("Sin conexión", "No se pudo editar el aviso. Verifica que tengas saldo o datos para navegar.", "warning");
      return; 
    }

    try {
      await editarTachuelaBD(id, datosActualizados.titulo, datosActualizados.notas);
      if (perfilUsuario) {
        let detalles = `Se modificó el aviso. Nuevo título: "${datosActualizados.titulo}".`;
        if (datosActualizados.notas && datosActualizados.notas.trim() !== '') {
          detalles += `\n📝 Informe/Notas: ${datosActualizados.notas}`;
        }
        registrarLog(perfilUsuario.id, 'Aviso Editado', 'tachuela', detalles);
      }
      setTachuelaLeida(null); 
    } catch (error) {
      mostrarAlerta("Error de conexión", "No se pudo editar el aviso.", "danger");
    }
  };

  useEffect(() => {
    if (modoOscuro) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('pm_modo_oscuro', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('pm_modo_oscuro', 'false');
    }
  }, [modoOscuro]);

  useEffect(() => {
    if (congregacionActiva) setNombreCongregacionUI(congregacionActiva.nombre);
  }, [congregacionActiva]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (nombreCongregacionUI && congregacionActiva && nombreCongregacionUI !== congregacionActiva.nombre && nombreCongregacionUI !== 'Nueva Congregación') {
        guardarNombreCongregacionBD(nombreCongregacionUI);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [nombreCongregacionUI]);

  const mostrarModalBienvenida = congregacionActiva?.nombre === 'Nueva Congregación';

  const manejarBotonAtras = useCallback(async (hayModalesAbiertos = false) => {
    // ★ INTERCEPTAMOS TODOS LOS MODALES DE PANTALLA COMPLETA
    if (mostrandoArca || mostrandoMinijuego || mostrandoS13 || mostrandoInforme || mostrandoTutorial || territorioCroquis) {
      setMostrandoArca(false);
      setMostrandoMinijuego(false);
      setMostrandoS13(false);
      setMostrandoInforme(false);
      setMostrandoTutorial(false);
      setTerritorioCroquis(null);
      return false;
    }

    if (hayModalesAbiertos === true) {
      setMenuAbierto(false);
      return false; 
    }

    if (territorioSeleccionado || edificioSeleccionado || tachuelaLeida || revisitaLectura || revisitaEditando || revisitaExpandida) {
      setTerritorioSeleccionado(null);
      setEdificioSeleccionado(null);
      setTachuelaLeida(null);
      setRevisitaLectura(null);
      setRevisitaEditando(null);
      setRevisitaExpandida(null);
      return false; 
    }

    if (menuAbierto) {
      setMenuAbierto(false);
      return false; 
    }

    if (enModoTrazado || enModoEdificios || enModoTachuela || enModoRevisita || tachuelaTemporal || marcadorRevisitaTemporal) {
      const confirmar = await mostrarConfirmacion(
        "Cancelar acción",
        "¿Deseas cancelar lo que estás haciendo y volver al mapa principal?",
        "warning",
        "Sí, salir"
      );
      
      if (confirmar) {
        cancelarTrazadoYSalir(); 
        limpiarModo(); 
        setTachuelaTemporal(null);
        setMarcadorRevisitaTemporal(null);
      }
      return false; 
    }

    const confirmarSalir = await mostrarConfirmacion(
      "Salir de PredicaMap",
      "¿Estás seguro que deseas salir de la aplicación?",
      "danger",
      "Salir de la app"
    );
    
    return confirmarSalir;
    
  }, [
    // ★ AÑADIMOS mostrandoTutorial y territorioCroquis a las dependencias
    mostrandoArca, mostrandoMinijuego, mostrandoS13, mostrandoInforme, mostrandoTutorial, territorioCroquis,
    menuAbierto, territorioSeleccionado, edificioSeleccionado, tachuelaLeida, revisitaLectura, revisitaEditando, revisitaExpandida,
    enModoTrazado, enModoEdificios, enModoTachuela, enModoRevisita, tachuelaTemporal, marcadorRevisitaTemporal,
    cancelarTrazadoYSalir, limpiarModo, mostrarConfirmacion
  ]);

  useBotonAtrasCelular(manejarBotonAtras);

  if (congregacionActiva?.enlace_corto) {
    localStorage.setItem('pm_enlace_corto', congregacionActiva.enlace_corto);
  }

  useEnfoqueCompartido({
    secciones,
    tachuelas,
    alVolarATerritorio: volarATerritorio,
    alSeleccionarTachuela: setTachuelaLeida,
    setCoordenadasActuales,
    setZoomActual
  });

  return (
    <div className="w-screen h-[100dvh] overflow-hidden bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-200">
      
      {mostrandoArca && (
        <VistaArca 
          animalesDesbloqueados={animalesDesbloqueados} 
          alCerrar={() => setMostrandoArca(false)} 
          alReconectarMapa={reactivarTiempoReal}
        />
      )}

      {mostrandoMinijuego && (
        <VistaArca
          animalesDesbloqueados={animalesDesbloqueados}
          alCerrar={() => setMostrandoMinijuego(false)}
          alReconectarMapa={reactivarTiempoReal}
        />
      )}

      {mostrandoS13 && puedeVerS13 && (
        <SeccionRegistroS13
          congregacionId={targetCongId}
          territoriosGuardados={secciones}
          alCerrar={() => setMostrandoS13(false)}
        />
      )}

      {mostrandoInforme && (
        <VistaInformeServicio 
          alCerrar={() => setMostrandoInforme(false)} 
        />
      )}

      {/* ★ RENDERIZAMOS EL TUTORIAL ★ */}
      {mostrandoTutorial && (
        <VistaTutorial 
          perfilUsuario={perfilUsuario} 
          alCerrar={() => setMostrandoTutorial(false)} 
        />
      )}

      {territorioCroquisActivo && (
        <VistaCroquis
          territorio={territorioCroquisActivo}
          puedeEditar={puedeEditarCroquis}
          alGuardarCroquis={manejarGuardarCroquis}
          alCerrar={() => setTerritorioCroquis(null)}
        />
      )}

      <CelebracionMeta />

      {mostrarModalBienvenida && (
        <ModalBienvenida 
          nombreNuevoSetup={nombreNuevoSetup} setNombreNuevoSetup={setNombreNuevoSetup}
          textoBusqueda={textoBusqueda} setTextoBusqueda={setTextoBusqueda}
          buscarCiudadEnServidor={buscarCiudadEnServidor} resultadosCiudades={resultadosCiudades}
          seleccionarCiudad={seleccionarCiudad} cargando={cargando} guardarNombreCongregacionBD={guardarNombreCongregacionBD}
          ciudadSeleccionada={ciudadSeleccionada}
        />
      )}

      <CabeceraCongregacion 
        nombreCongregacion={nombreCongregacionUI} 
        alAbrirMenu={() => setMenuAbierto(true)} 
        perfilUsuario={perfilUsuario}
        modoAhorro={modoAhorro}
        alReactivar={reactivarTiempoReal}
      />

      <MenuLateral 
        abierto={menuAbierto} alCerrar={() => setMenuAbierto(false)} nombreCongregacion={nombreCongregacionUI} 
        alCambiarNombreCongregacion={setNombreCongregacionUI} seccionesGuardadas={secciones} edificiosGuardados={edificios} 
        alEliminarSeccion={manejarEliminarTerritorio} alCompletarTerritorio={manejarCompletarTerritorio} reiniciarTerritorioEnBD={manejarReiniciarTerritorio} 
        alVolarATerritorio={volarATerritorio} textoBusqueda={textoBusqueda} alCambiarTextoBusqueda={setTextoBusqueda} alBuscar={buscarCiudadEnServidor}
        resultadosCiudades={resultadosCiudades} alSeleccionarCiudad={seleccionarCiudad} nombreTerritorio={nombreNuevoTerritorio} alCambiarNombre={setNombreNuevoTerritorio}
        colorTerritorio={colorNuevoTerritorio} alCambiarColor={setColorNuevoTerritorio} notasTerritorio={notasNuevoTerritorio} alCambiarNotas={setNotasNuevoTerritorio}
        
        alEmpezarATrazar={() => cambiarModo(MODOS_MAPA.TRAZADO)}
        alActivarModoEdificios={(tipoSeleccionado) => {
          const esNoVisitar = tipoSeleccionado === 'no_visitar';
          setTipoEdificioSiembra(esNoVisitar ? 'casa' : tipoSeleccionado);
          setEstadoEdificioSiembra(esNoVisitar ? 'no_responde' : 'pendiente');
          cambiarModo(MODOS_MAPA.EDIFICIOS);
        }}
        
        mostrarCalles={mostrarCalles} alCambiarMostrarCalles={setMostrarCalles} mostrarLugares={mostrarLugares} alCambiarMostrarLugares={setMostrarLugares}
        perfilUsuario={perfilUsuario} usuariosEquipo={usuariosEquipo} alEliminarMiembro={eliminarMiembroEquipo} alCrearLinkInvitacion={crearLinkInvitacion}
        alCrearInvitacionNuevaCongregacion={crearInvitacionNuevaCongregacion}
        listaCongregaciones={listaCongregaciones} congregacionContextoId={congregacionContextoId} alSeleccionarCongregacionContexto={alSeleccionarCongregacionContexto}
        asignarTerritorioEnBD={asignarTerritorioEnBD} actualizarNotasSeccionEnBD={actualizarNotasSeccionEnBD} actualizarDetallesSeccionEnBD={actualizarDetallesSeccionEnBD} alEliminarCongregacion={eliminarCongregacionMasterBD}
        marcadoresPersonales={gestorRevisitas.marcadores} alVolarARevisita={(m) => { setCoordenadasActuales([m.lat, m.lng]); setZoomActual(19); setMenuAbierto(false); }}
        alEditarRevisita={(m) => { setRevisitaEditando(m); setMenuAbierto(false); }} alEliminarRevisita={gestorRevisitas.eliminarMarcador} alCompartirRevisita={gestorRevisitas.compartirMarcador}
        alExportarBackup={gestorRevisitas.exportarBackup} alImportarBackup={gestorRevisitas.importarBackup} revisitaExpandida={revisitaExpandida} setRevisitaExpandida={setRevisitaExpandida}
        
        logs={logs} 
        cargandoLogs={cargandoLogs} 
        recargarLogs={cargarLogs} 
        actualizarNombrePerfilBD={actualizarNombrePerfilBD} 
        alReordenarTerritorio={reordenarTerritorioEnBD}
        modoOscuro={modoOscuro} 
        alCambiarModo={() => setModoOscuro(!modoOscuro)}
        pagina={pagina}
        totalPaginas={totalPaginas}
        alCambiarPagina={cambiarPagina}
        estiloMapa={estiloMapa}
        alCambiarEstiloMapa={alCambiarEstiloMapa}

        registrarAsignacionS13={registrarAsignacionS13}
        
        alAbrirArca={() => {
          setMenuAbierto(false); 
          setTimeout(() => setMostrandoArca(true), 300); 
        }}
        alAbrirS13={() => {
          setMenuAbierto(false);
          setTimeout(() => setMostrandoS13(true), 300);
        }}
        alAbrirInforme={() => {
          setMenuAbierto(false);
          setTimeout(() => setMostrandoInforme(true), 300);
        }}
        // ★ PASAMOS LA PROPIEDAD AL MENÚ
        alAbrirTutorial={() => {
          setMenuAbierto(false);
          setTimeout(() => setMostrandoTutorial(true), 300);
        }}
        
        congregacionActiva={congregacionActiva}
        alActualizarPermisoMiembro={actualizarPermisoMiembroBD}
        alActualizarPermisoCongregacion={actualizarPermisoCongregacionBD}
      />

      <MenuEdificio 
        edificio={edificioSeleccionado} 
        perfilUsuario={perfilUsuario} 
        congregacionActiva={congregacionActiva}
        alCerrar={() => setEdificioSeleccionado(null)} 
        alCambiarEstado={cambiarEstadoEdificioTemp} 
        alCambiarDireccion={(nuevaDir) => setEdificioSeleccionado(prev => ({ ...prev, direccion: nuevaDir }))} 
        notasTemp={edificioSeleccionado?.notas || ''} 
        alCambiarNotasTemp={(nuevasNotas) => setEdificioSeleccionado(prev => ({ ...prev, notas: nuevasNotas }))} 
        alGuardar={manejarGuardarEdificio} 
        alEliminar={manejarEliminarEdificio} 
      />

      <MenuTerritorio 
        territorio={territorioSeleccionado} 
        edificios={edificios} 
        perfilUsuario={perfilUsuario} 
        alCerrar={() => setTerritorioSeleccionado(null)} 
        alCompletar={manejarCompletarTerritorio} 
        alReiniciar={manejarReiniciarTerritorio} 
        alGuardarNotas={actualizarNotasSeccionEnBD}
        alAbrirCroquis={(t) => { setTerritorioSeleccionado(null); setTerritorioCroquis(t); }}
        nombreCongregacion={congregacionActiva?.nombre}
        enlaceCorto={congregacionActiva?.enlace_corto}
      />

      {enModoTrazado && !mostrarModalBienvenida && <ControlesTrazado puntosContados={puntosTrazadoActual.length} alDeshacer={deshacerUltimoPunto} alLimpiar={limpiarTrazadoCompleto} alCancelar={cancelarTrazadoYSalir} alGuardar={guardarNuevaSeccionEnBD} />}

      {enModoEdificios && !edificioSeleccionado && !mostrarModalBienvenida && (
        <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 z-[2000] animate-slide-up">
          <button onClick={limpiarModo} className="bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 px-6 rounded-full shadow-2xl shadow-rose-600/30 active:scale-95 transition-all text-xs border border-rose-400">Detener Siembra de Casas</button>
        </div>
      )}

      {enModoTachuela && !tachuelaTemporal && !mostrarModalBienvenida && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-[2000] bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-5 py-2.5 rounded-full shadow-2xl border-2 border-cyan-500 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3 animate-slide-up">
          <span className="flex items-center gap-1.5"><span className="text-base animate-pulse">📌</span> Toca para fijar</span>
          <button onClick={limpiarModo} className="bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 px-2.5 py-1 rounded-md text-[10px] hover:bg-rose-200 transition-colors">Cancelar</button>
        </div>
      )}

      {enModoRevisita && !marcadorRevisitaTemporal && !mostrarModalBienvenida && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-[2000] bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-5 py-2.5 rounded-full shadow-2xl border-2 border-purple-500 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3 animate-slide-up">
          <span className="flex items-center gap-1.5"><BookmarkPlus size={14} className="text-purple-500 animate-pulse"/> Toca para ubicar</span>
          <button onClick={limpiarModo} className="bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 px-2.5 py-1 rounded-md text-[10px] hover:bg-rose-200 transition-colors">Cancelar</button>
        </div>
      )}

      {!enModoTrazado && !enModoEdificios && !enModoTachuela && !enModoRevisita && !mostrarModalBienvenida && (
        <div className="absolute bottom-[14px] right-14 z-[2000] flex items-center gap-2 animate-slide-up">
          
          <button 
            onClick={() => cambiarModo(MODOS_MAPA.REVISITA)} 
            className="bg-purple-600 text-white w-12 h-12 rounded-2xl shadow-xl shadow-purple-600/30 flex flex-col items-center justify-center hover:bg-purple-500 hover:scale-105 active:scale-95 transition-all border border-purple-500"
          >
            <BookmarkPlus size={18} className="mb-0.5" />
            <span className="text-[7px] font-black uppercase tracking-wider">Revisita</span>
          </button>
          
          {puedeCrearTachuela ? (
            <button 
              onClick={() => cambiarModo(MODOS_MAPA.TACHUELA)} 
              className="bg-cyan-600 text-white w-12 h-12 rounded-2xl shadow-xl shadow-cyan-600/30 flex flex-col items-center justify-center hover:bg-cyan-500 hover:scale-105 active:scale-95 transition-all border border-cyan-500"
            >
              <span className="text-base leading-none mb-0.5">📌</span>
              <span className="text-[7px] font-black uppercase tracking-wider">Aviso</span>
            </button>
          ) : (
            <div className="w-12 h-12 pointer-events-none"></div>
          )}
        </div>
      )}

      <main className="flex-1 w-full relative z-10">
        <VisorMapa 
          centroInicial={[23.6345, -102.5528]} zoomInicial={5} centroActual={coordenadasActuales} zoomActual={zoomActual} setZoomActual={setZoomActual} 
          secciones={secciones} edificios={edificios} alSeleccionarEdificio={setEdificioSeleccionado} enModoTrazado={enModoTrazado} enModoEdificios={enModoEdificios}
          puntosTrazadoActual={puntosTrazadoActual} colorTrazadoActual={colorNuevoTerritorio}
          alRegistrarPuntoTrazado={(coords) => {
            if (enModoTachuela) setTachuelaTemporal({ lat: coords[0], lng: coords[1], estilo: coords[2] || '📌' });
            else if (enModoRevisita) setMarcadorRevisitaTemporal({ lat: coords[0], lng: coords[1] });
            else manejarClickMapa(coords);
          }} 
          mostrarCalles={mostrarCalles} estiloMapa={estiloMapa} mostrarLugares={mostrarLugares} alSeleccionarTerritorio={setTerritorioSeleccionado}
          enModoTachuela={enModoTachuela} tachuelasGrupales={tachuelas} alSeleccionarTachuela={setTachuelaLeida} tachuelaTemporal={tachuelaTemporal}
          enModoRevisita={enModoRevisita} marcadoresPersonales={gestorRevisitas.marcadores} alSeleccionarRevisita={setRevisitaLectura} marcadorTemporal={marcadorRevisitaTemporal}
        />
        
        {(enModoTrazado || enModoEdificios || enModoTachuela || enModoRevisita) && !mostrarModalBienvenida && (
          <div className="absolute top-0 left-4 z-[1000] bg-white/90 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-b-lg shadow-md text-[10px] font-semibold text-slate-700 dark:text-slate-300 pointer-events-none border-b border-l border-r border-slate-200 dark:border-slate-800 animate-in slide-in-from-top-2 fade-in">
            {enModoTrazado && <span className="text-rose-500 animate-pulse font-bold">✏️ Dibujando territorio...</span>}
            {enModoEdificios && <span className="text-emerald-500 animate-pulse font-bold">🏠 Toca los techos en el mapa</span>}
            {enModoTachuela && <span className="text-cyan-500 animate-pulse font-bold">📌 Modo Aviso Grupal</span>}
            {enModoRevisita && <span className="text-purple-500 animate-pulse font-bold">📍 Modo Revisita</span>}
          </div>
        )}
      </main>

      {tachuelaTemporal && <ModalFormularioTachuela alGuardar={manejarGuardarTachuela} alCancelar={() => { setTachuelaTemporal(null); limpiarModo(); }} />}
      
      {tachuelaLeida && (
        <ModalInfoTachuela 
          tachuela={tachuelaLeida} 
          puedeEliminar={puedeCrearTachuela} 
          alEliminar={() => manejarEliminarTachuela(tachuelaLeida.id, tachuelaLeida.titulo)} 
          alEditar={manejarEditarTachuela} 
          alCerrar={() => setTachuelaLeida(null)} 
          nombreCongregacion={congregacionActiva?.nombre}
          enlaceCorto={congregacionActiva?.enlace_corto}
        />
      )}

      {(marcadorRevisitaTemporal || revisitaEditando) && (
        <ModalFormularioRevisita marcadorEditando={revisitaEditando}
          alGuardar={(datos) => {
            if (revisitaEditando) { gestorRevisitas.editarMarcador(revisitaEditando.id, datos); setRevisitaEditando(null); } 
            else { gestorRevisitas.agregarMarcador(marcadorRevisitaTemporal.lat, marcadorRevisitaTemporal.lng, datos.titulo, datos.fechaProgramada, datos.notas); setMarcadorRevisitaTemporal(null); limpiarModo(); }
          }}
          alCancelar={() => { setMarcadorRevisitaTemporal(null); setRevisitaEditando(null); limpiarModo(); }}
        />
      )}
      {revisitaLectura && (
        <ModalInfoLecturaRevisita 
          revisita={revisitaLectura} 
          alGuardar={(id, datos) => {
            gestorRevisitas.editarMarcador(id, datos);
            setRevisitaLectura({ ...revisitaLectura, ...datos }); 
          }} 
          alCerrar={() => setRevisitaLectura(null)} 
        />
      )}
    </div>
  );
}