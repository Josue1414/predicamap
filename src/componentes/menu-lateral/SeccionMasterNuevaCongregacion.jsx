// src/componentes/menu-lateral/SeccionMasterNuevaCongregacion.jsx
import React, { useState } from 'react';
import { UserPlus, Share2, ChevronUp, ChevronDown } from 'lucide-react';
import { useAlertas } from '../../context/ContextoAlertas';

export default function SeccionMasterNuevaCongregacion({
  alCrearInvitacion,
  acordeonActivo,
  alternarAcordeon
}) {
  const [generandoInvitacion, setGenerandoInvitacion] = useState(false);
  const { mostrarAlerta } = useAlertas();

  const manejarEnviarInvitacion = async () => {
    if (generandoInvitacion || !alCrearInvitacion) return;

    const ventana = window.open('about:blank', '_blank');
    if (ventana) ventana.opener = null;
    setGenerandoInvitacion(true);

    try {
      const enlaceWhatsApp = await alCrearInvitacion();
      if (!enlaceWhatsApp) throw new Error('No se pudo generar el enlace de invitación.');

      if (ventana) ventana.location.href = enlaceWhatsApp;
      else window.location.href = enlaceWhatsApp;
    } catch (error) {
      if (ventana) ventana.close();
      console.error('Error al crear invitación para nueva congregación:', error);
      mostrarAlerta('No se pudo crear la invitación', error.message, 'danger');
    } finally {
      setGenerandoInvitacion(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-950 rounded-xl border border-emerald-100 dark:border-emerald-900/30 overflow-hidden shadow-sm">
      <button onClick={() => alternarAcordeon('master_nueva')} className="w-full p-3 flex justify-between items-center bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors">
        <span className="font-bold text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <UserPlus size={16} className="text-emerald-500"/> Registrar Nueva Congregación
        </span>
        {acordeonActivo === 'master_nueva' ? <ChevronUp size={16} className="text-emerald-400" /> : <ChevronDown size={16} className="text-emerald-400" />}
      </button>
      
      {acordeonActivo === 'master_nueva' && (
        <div className="p-4 bg-white dark:bg-slate-950 space-y-3">
          <p className="text-[11px] text-slate-500 leading-tight">
            El enlace permite crear una sola cuenta y congregación. Si se comparte, podrá usarlo quien lo active primero.
          </p>
          <button
            type="button"
            onClick={manejarEnviarInvitacion}
            disabled={generandoInvitacion}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-wait text-white font-bold text-[11px] rounded-lg flex justify-center items-center gap-2 transition-all shadow-md shadow-emerald-600/20"
          >
            <Share2 size={14} /> {generandoInvitacion ? 'Generando enlace único...' : 'Enviar Invitación por WhatsApp'}
          </button>
        </div>
      )}
    </div>
  );
}