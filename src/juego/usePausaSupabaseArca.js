// src/juego/usePausaSupabaseArca.js
import { useEffect, useRef } from 'react';
import { supabase } from '../utilidades/clienteSupabase';

export default function usePausaSupabaseArca(alReconectarMapa) {
  const reconectarRef = useRef(alReconectarMapa);
  reconectarRef.current = alReconectarMapa;

  useEffect(() => {
    window.__predicamapEnArca = true;
    try {
      supabase.realtime?.disconnect();
    } catch (err) {
      console.warn('[Arca] No se pudo pausar Realtime:', err);
    }

    return () => {
      window.__predicamapEnArca = false;
      if (navigator.onLine) {
        try {
          supabase.realtime?.connect();
        } catch (err) {
          console.warn('[Arca] No se pudo reconectar Realtime:', err);
        }
        reconectarRef.current?.();
      }
    };
  }, []);
}