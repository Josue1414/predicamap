// src/componentes/VistaTutorial.jsx
import React, { useState } from 'react';
import { 
  X, ChevronDown, ChevronUp, BookOpen, 
  Map, MapPin, FileSpreadsheet, FileText, 
  Home, CheckCircle2, BookmarkPlus, Sun, 
  User, Users, History, Search, PenTool, List 
} from 'lucide-react';

export default function VistaTutorial({ alCerrar, perfilUsuario }) {
  const [temaExpandido, setTemaExpandido] = useState(null);

  // Mapeamos los roles. Si no hay perfil, asumimos Publicador.
  const rol = perfilUsuario?.rol || 'Publicador';

  // Base de datos de tutoriales con iconos y colores calcados del menú lateral
  const tutorialesBD = [
    {
      id: 'crear-territorios',
      titulo: '¿Cómo crear territorios?',
      descripcion: 'Ve al Menú Lateral > Gestión de Campo > Crear Territorio. Toca las esquinas en el mapa para formar un polígono (mínimo 3 puntos). Asígnale un nombre, elige un color y guárdalo.',
      gif: null,
      icono: <PenTool size={18} />,
      clasesColor: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20',
      visiblePara: ['Administrador', 'Administrador Mayor', 'Capitán']
    },
    {
      id: 'sembrar-casas',
      titulo: 'Sembrar calles y casas',
      descripcion: 'Abre el Menú Lateral > Gestión de Campo > Sembrar Calles / Casas. Antes de ir al mapa, elige una sola opción: Calle, Casa/Edificio o, si eres administrador, No Visitar. Después toca dentro de un territorio y confirma el nombre y las observaciones del punto.',
      gif: null,
      icono: <MapPin size={18} />,
      clasesColor: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20',
      visiblePara: ['Administrador', 'Administrador Mayor', 'Capitán']
    },
    {
      id: 'estado-calle-casa',
      titulo: 'Marcar como completado o faltante una calle',
      descripcion: 'Toca un punto ya plantado para abrirlo. En calles y casas normales puedes cambiar entre "Faltante" (Naranja) y "Completado" (Verde). "No Visitar" se elige al sembrar la casa y luego se muestra como un estado fijo, sin esas opciones.',
      gif: null,
      icono: <Home size={18} />,
      clasesColor: 'text-orange-500 bg-orange-50 dark:bg-orange-900/20',
      visiblePara: ['Publicador', 'Precursor', 'Capitán', 'Administrador', 'Administrador Mayor']
    },
    {
      id: 'completar-territorio',
      titulo: 'Completar un territorio y compartir notas',
      descripcion: 'Toca cualquier parte de color del territorio para abrir su menú. Abajo verás el botón "Marcar TODO Completado". Además, las notas u observaciones que escribas aquí serán visibles para todos los publicadores que abran este territorio.',
      gif: null,
      icono: <List size={18} />,
      clasesColor: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20',
      visiblePara: ['Capitán', 'Administrador', 'Administrador Mayor']
    },
    {
      id: 'registro-s13',
      titulo: 'El Registro S-13',
      descripcion: 'En el Menú Lateral, abre "Registro S-13". Aquí podrás llevar el control exacto de a quién se le asignó un territorio y en qué fecha se completó. Es ideal para tener listo el registro oficial de la congregación sin usar papel.',
      gif: null,
      icono: <FileSpreadsheet size={18} />,
      clasesColor: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20',
      visiblePara: ['Administrador', 'Administrador Mayor']
    },
    {
      id: 'informes',
      titulo: 'El Informe de Servicio',
      descripcion: 'Abre "Informes de Servicio" en el Menú Lateral. Podrás ver, agregar o editar las horas y publicaciones de los publicadores, y descargar el reporte mensual completo en PDF o Excel.',
      gif: null,
      icono: <FileText size={18} />,
      clasesColor: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20',
      visiblePara: ['Administrador', 'Administrador Mayor']
    },
    {
      id: 'revisitas',
      titulo: 'Guardar y organizar Revisitas',
      descripcion: 'Usa el botón morado de "Revisita" en la parte inferior de la pantalla principal. Coloca el pin donde vive la persona, agrega su nombre, fecha para volver y notas de lo que hablaron. ¡Tus revisitas son 100% privadas y solo tú puedes verlas!',
      gif: null,
      icono: <BookmarkPlus size={18} />,
      clasesColor: 'text-purple-500 bg-purple-50 dark:bg-purple-900/20',
      visiblePara: ['Publicador', 'Precursor', 'Capitán', 'Administrador', 'Administrador Mayor']
    },
    {
      id: 'progreso',
      titulo: 'Mi Progreso Mensual',
      descripcion: 'En "Mi Progreso Mensual" registra las horas y minutos de tu actividad; se acumulan en el total del mes y puedes consultarlos en el calendario. Al tocar un día pasado o actual puedes corregir sus horas y crear varias notas de estudios o revisitas en tu Diario personal, cada una con su propio color. Estas notas no cuentan para el total de estudios. Solo tú puedes ver estos datos porque se guardan únicamente en tu dispositivo. Usa "Exportar" para guardar un respaldo e "Importar" para recuperarlo si cambias de dispositivo o reinstalas la app.',
      gif: null,
      icono: <Sun size={18} />,
      clasesColor: 'text-amber-500 bg-amber-50 dark:bg-amber-900/20',
      visiblePara: ['Publicador', 'Precursor', 'Capitán', 'Administrador', 'Administrador Mayor']
    },
    {
      id: 'perfil',
      titulo: 'Mi Perfil',
      descripcion: 'En "Mi Perfil" puedes actualizar tu nombre visible, solicitar un correo para cambiar tu contraseña y elegir distintos modos de vista del mapa, incluidas varias vistas satelitales con o sin calles. También puedes mostrar u ocultar las calles y los nombres de lugares.',
      gif: null,
      icono: <User size={18} />,
      clasesColor: 'text-slate-500 bg-slate-100 dark:bg-slate-800',
      visiblePara: ['Publicador', 'Precursor', 'Capitán', 'Administrador', 'Administrador Mayor']
    },
    {
      id: 'directorio',
      titulo: 'Directorio y Accesos',
      descripcion: 'En "Directorio y Accesos" controlas quién puede entrar a la congregación. Puedes generar enlaces de invitación, cambiar los roles de los hermanos (a Capitán, Precursor, etc.) y eliminar usuarios inactivos.',
      gif: null,
      icono: <Users size={18} />,
      clasesColor: 'text-fuchsia-500 bg-fuchsia-50 dark:bg-fuchsia-900/20',
      visiblePara: ['Precursor', 'Capitán', 'Administrador', 'Administrador Mayor']
    },
    {
      id: 'historial',
      titulo: 'Historial de Actividad',
      descripcion: '¿Quieres saber quién completó una casa o cuándo se borró un territorio? Revisa un registro cronológico detallado de todas las acciones realizadas en el mapa por los miembros de la congregación.',
      gif: null,
      icono: <History size={18} />,
      clasesColor: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20',
      visiblePara: ['Capitán', 'Administrador', 'Administrador Mayor']
    },
    {
      id: 'buscar',
      titulo: 'Buscar en el Mapa',
      descripcion: 'Usa "Buscar en el Mapa" al final del menú para escribir el nombre de cualquier ciudad, municipio o colonia. El mapa volará automáticamente y se centrará en ese lugar para que empieces a trazar.',
      gif: null,
      icono: <Search size={18} />,
      clasesColor: 'text-slate-500 bg-slate-100 dark:bg-slate-800',
      visiblePara: ['Publicador', 'Precursor', 'Capitán', 'Administrador', 'Administrador Mayor']
    }
  ];

  // Filtrar tutoriales permitidos para el usuario actual
  const tutorialesVisibles = tutorialesBD.filter(t => t.visiblePara.includes(rol));

  const alternarTema = (id) => {
    setTemaExpandido(temaExpandido === id ? null : id);
  };

  return (
    <div className="fixed inset-0 z-[5000] flex flex-col bg-slate-50 dark:bg-slate-950 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="relative z-20 bg-indigo-600/90 dark:bg-indigo-900/90 backdrop-blur-xl px-5 py-4 border-b border-indigo-500/30 shadow-md flex items-center justify-between shrink-0">
        <h2 className="text-white font-black uppercase tracking-widest text-sm flex items-center gap-2 drop-shadow-sm">
          <BookOpen size={18} className="text-amber-300" /> Tutoriales de Uso
        </h2>
        <button onClick={alCerrar} className="w-10 h-10 flex items-center justify-center bg-white/20 hover:bg-white/30 rounded-lg text-white backdrop-blur-md active:scale-95 transition-all border border-white/20">
          <X size={20} strokeWidth={2.5} />
        </button>
      </div>

      {/* Contenido Principal */}
      <div className="flex-1 overflow-y-auto scroll-limpio p-4 md:p-6 lg:max-w-4xl lg:mx-auto w-full">
        
        <div className="mb-6">
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Aprende a usar PredicaMap</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Toca cualquier tema para ver las instrucciones y ejemplos paso a paso.</p>
        </div>

        <div className="space-y-3 pb-8">
          {tutorialesVisibles.map((t) => {
            const estaAbierto = temaExpandido === t.id;
            return (
              <div key={t.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm transition-all">
                
                <button 
                  onClick={() => alternarTema(t.id)} 
                  className={`w-full p-4 flex items-center justify-between text-left transition-colors ${estaAbierto ? 'bg-indigo-50/50 dark:bg-slate-800/50' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'}`}
                >
                  <div className="flex items-center gap-3 pr-4">
                    {/* Renderizamos el icono y color específicos de cada sección */}
                    <div className={`p-2 rounded-xl shrink-0 transition-colors ${t.clasesColor}`}>
                      {t.icono}
                    </div>
                    <span className="font-bold text-sm text-slate-700 dark:text-slate-200 leading-tight">
                      {t.titulo}
                    </span>
                  </div>
                  {estaAbierto ? <ChevronUp size={20} className="text-indigo-500 shrink-0" /> : <ChevronDown size={20} className="text-slate-400 shrink-0" />}
                </button>

                {estaAbierto && (
                  <div className="p-4 md:p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 animate-in slide-in-from-top-2">
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium mb-4">
                      {t.descripcion}
                    </p>
                    
                    {t.gif ? (
                      <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-md bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
                        <img src={t.gif} alt={t.titulo} className="max-w-full h-auto object-cover" loading="lazy" />
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 bg-slate-100/50 dark:bg-slate-900">
                        <BookOpen size={24} className="mb-2 opacity-50" />
                        <span className="text-xs font-bold uppercase tracking-widest text-center">Video o GIF en preparación</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
}