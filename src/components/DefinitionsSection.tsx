import { useMemo, useState } from 'react';
import type { ComponentType, CSSProperties } from 'react';
import {
  Activity, ArrowRight, BookOpen, ChevronDown, ChevronsDownUp, ChevronsUpDown,
  CircuitBoard, Cpu, Database, Gauge, Info, Layers, Search, Star, X, Zap,
} from 'lucide-react';
import { AccordionPanel } from './AccordionPanel';
import { useStoredState } from '../hooks/useStoredState';
import {
  ComponentId, HARDWARE_COMPONENTS, PHASES, PhaseId, SIMULATOR_STEPS,
} from '../data/vonNeumannData';

type GroupId = 'UC' | 'UAL' | 'RAM' | 'BUS';

interface GroupMeta {
  id: GroupId;
  title: string;
  short: string;
  description: string;
  icon: ComponentType<{ className?: string; style?: CSSProperties }>;
  accentLight: string;
  accentDark: string;
  softLight: string;
  softDark: string;
  borderLight: string;
  borderDark: string;
}

const GROUP_META: Record<GroupId, GroupMeta> = {
  UC: {
    id: 'UC', title: 'Unidad de Control', short: 'UC',
    description: 'Coordina el ciclo: genera el reloj, ordena las microórdenes e interpreta la instrucción.',
    icon: Cpu, accentLight: '#2563EB', accentDark: '#60A5FA',
    softLight: '#EFF6FF', softDark: 'rgba(37,99,235,.14)', borderLight: '#93C5FD', borderDark: '#2563EB',
  },
  UAL: {
    id: 'UAL', title: 'Unidad Aritmético-Lógica', short: 'UAL',
    description: 'Recibe operandos, calcula resultados y actualiza las banderas y el acumulador.',
    icon: CircuitBoard, accentLight: '#059669', accentDark: '#34D399',
    softLight: '#ECFDF5', softDark: 'rgba(5,150,105,.14)', borderLight: '#6EE7B7', borderDark: '#059669',
  },
  RAM: {
    id: 'RAM', title: 'Memoria Principal', short: 'RAM',
    description: 'Almacena programa y datos; selecciona posiciones e intercambia valores con la CPU.',
    icon: Database, accentLight: '#D97706', accentDark: '#FBBF24',
    softLight: '#FFFBEB', softDark: 'rgba(217,119,6,.14)', borderLight: '#FCD34D', borderDark: '#D97706',
  },
  BUS: {
    id: 'BUS', title: 'Buses del Sistema', short: 'BUS',
    description: 'Transportan señales de control, direcciones y datos entre la CPU y la memoria.',
    icon: Zap, accentLight: '#7C3AED', accentDark: '#A78BFA',
    softLight: '#F5F3FF', softDark: 'rgba(124,58,237,.14)', borderLight: '#C4B5FD', borderDark: '#7C3AED',
  },
};

const GROUP_ORDER: GroupId[] = ['UC', 'UAL', 'RAM', 'BUS'];

const PHASE_DEFINITIONS: Record<PhaseId, { definition: string; inputs: string; outputs: string }> = {
  1: {
    definition: 'La dirección de la siguiente instrucción, contenida en el RCP, se transfiere al RD. El Selector de Memoria habilita la celda correspondiente y su contenido se lee en el Registro de Intercambio, que lo entrega al Registro de Instrucción de la UC. El RCP se incrementa en 1 para apuntar a la siguiente instrucción.',
    inputs: 'RCP → Bus de direcciones → RD → Selector', outputs: 'Instrucción en el RI (UC)',
  },
  2: {
    definition: 'El Decodificador recibe la instrucción del RI, extrae el código de operación y los bits de dirección. El Secuenciador emite las microórdenes necesarias. Si la operación es aritmética, el valor se prepara en la UAL: RI → Registros de Entrada → Circuito Operacional → Acumulador.',
    inputs: 'Instrucción del RI (UC)', outputs: 'Operando preparado en la UAL',
  },
  3: {
    definition: 'Solo se ejecuta si la instrucción necesita operandos en memoria. El RCP apunta a la referencia del dato, el Selector realiza la lectura y el contenido se entrega al Registro de Instrucción. Si los operandos ya están en registros, esta fase se omite y se continúa con la ejecución.',
    inputs: 'Dirección del dato en RCP', outputs: 'Dato listo en el RI (UC)',
  },
  4: {
    definition: 'El Decodificador interpreta el dato y se obtiene su valor en RAM. El Registro de Entrada lo entrega al Circuito Operacional o a la FPU. Se actualizan las banderas del Registro de Estado y se acumula el resultado. Si hay un segundo dato, se repiten las fases 3 y 4.',
    inputs: 'Dato en el Registro de Entrada (REN)', outputs: 'Acumulador + Registro de Estado',
  },
  5: {
    definition: 'El Decodificador obtiene la dirección del resultado y el Selector activa la escritura. El Acumulador envía el resultado al Registro de Intercambio, que lo escribe en la celda de RAM. También puede conservarse en un registro. Finalmente se busca la siguiente instrucción o se detiene el programa con FIN.',
    inputs: 'Acumulador (resultado)', outputs: 'Resultado en RAM o en un registro',
  },
};

interface DefinitionsSectionProps {
  dark: boolean;
  onOpenComponent: (id: ComponentId) => void;
  onOpenPhase: (id: PhaseId) => void;
}

const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function DefinitionsSection({ dark, onOpenComponent, onOpenPhase }: DefinitionsSectionProps) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<GroupId | 'all'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [expandedGroups, setExpandedGroups] = useStoredState<GroupId[]>('vn-glossary-groups-v2', GROUP_ORDER);
  const [expandedCards, setExpandedCards] = useStoredState<ComponentId[]>('vn-glossary-cards-v2', []);
  const [favorites, setFavorites] = useStoredState<ComponentId[]>('vn-glossary-favorites-v2', []);
  const [expandedPhases, setExpandedPhases] = useState<PhaseId[]>([]);
  const [collapsedSearchGroups, setCollapsedSearchGroups] = useState<GroupId[]>([]);
  const [phasesOpen, setPhasesOpen] = useState(true);

  const components = useMemo(() => Object.values(HARDWARE_COMPONENTS), []);
  const filtered = useMemo(() => {
    const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
    return components.filter((component) => {
      if (groupFilter !== 'all' && component.group !== groupFilter) return false;
      if (onlyFavorites && !favorites.includes(component.id)) return false;
      const text = normalize([component.fullName, component.shortLabel, component.alias, component.role, component.definition, ...component.keyPoints].join(' '));
      return terms.every((term) => text.includes(term));
    });
  }, [components, groupFilter, onlyFavorites, favorites, query]);

  const grouped = GROUP_ORDER.map((group) => ({ group, items: filtered.filter((c) => c.group === group) })).filter(({ items }) => items.length > 0);
  const searching = Boolean(query.trim());
  const allExpanded = filtered.length > 0 && phasesOpen && expandedPhases.length === PHASES.length && filtered.every((component) => expandedCards.includes(component.id) && (searching ? !collapsedSearchGroups.includes(component.group as GroupId) : expandedGroups.includes(component.group as GroupId)));
  const expandedCount = filtered.filter((component) => expandedCards.includes(component.id)).length;
  const surface = dark ? '#111827' : '#FFFFFF';
  const border = dark ? '#263245' : '#E2E8F0';
  const primary = dark ? '#F8FAFC' : '#0F172A';
  const secondary = dark ? '#94A3B8' : '#475569';

  const toggleCard = (id: ComponentId) => setExpandedCards((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
  const toggleGroup = (id: GroupId) => setExpandedGroups((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
  const toggleFavorite = (id: ComponentId) => setFavorites((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);

  const expandAll = () => {
    setCollapsedSearchGroups([]);
    setExpandedGroups(GROUP_ORDER);
    setExpandedCards((prev) => [...new Set([...prev, ...filtered.map((component) => component.id)])]);
    setPhasesOpen(true);
    setExpandedPhases(PHASES.map((phase) => phase.id));
  };
  const collapseAll = () => {
    setExpandedGroups([]);
    setExpandedCards([]);
    setExpandedPhases([]);
    setPhasesOpen(false);
    if (searching) setCollapsedSearchGroups(GROUP_ORDER);
  };

  const clearFilters = () => { setQuery(''); setGroupFilter('all'); setOnlyFavorites(false); setCollapsedSearchGroups([]); };

  const renderPhase = (phase: (typeof PHASES)[number]) => {
    const open = expandedPhases.includes(phase.id);
    const accent = dark ? phase.accentDark : phase.accentLight;
    const soft = dark ? phase.softBgDark : phase.softBgLight;
    const definition = PHASE_DEFINITIONS[phase.id];
    const count = SIMULATOR_STEPS.filter((step) => step.phase === phase.id).length;
    return (
      <article key={phase.id} className="rounded-xl border overflow-hidden transition-colors" style={{ backgroundColor: surface, borderColor: open ? accent : border }}>
        <button
          type="button"
          onClick={() => setExpandedPhases((prev) => prev.includes(phase.id) ? prev.filter((id) => id !== phase.id) : [...prev, phase.id])}
          aria-expanded={open}
          aria-controls={`glossary-phase-${phase.id}`}
          className="w-full text-left p-3 flex items-start gap-2.5 cursor-pointer hover:opacity-85 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <span className="w-7 h-7 shrink-0 rounded-lg flex items-center justify-center text-xs font-mono font-bold" style={{ backgroundColor: soft, color: accent }}>{phase.id}</span>
          <span className="flex-1 min-w-0">
            <span className="block text-xs font-bold leading-snug" style={{ color: primary }}>{phase.title.replace(/^\d+\.\s*/, '')}</span>
            <span className="block mt-1 text-[10px] font-mono" style={{ color: accent }}>{phase.code} · {count} pasos</span>
          </span>
          <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} style={{ color: secondary }} />
        </button>
        <AccordionPanel id={`glossary-phase-${phase.id}`} open={open}>
          <div className="px-3 pb-3 space-y-3">
            <p className="text-xs leading-relaxed" style={{ color: secondary }}>{definition.definition}</p>
            <div className="rounded-lg p-2.5 space-y-1.5 text-[11px]" style={{ backgroundColor: dark ? '#0B1120' : '#F8FAFC' }}>
              <p style={{ color: secondary }}><strong style={{ color: primary }}>Entrada:</strong> {definition.inputs}</p>
              <p style={{ color: secondary }}><strong style={{ color: primary }}>Salida:</strong> {definition.outputs}</p>
            </div>
            <button type="button" onClick={() => onOpenPhase(phase.id)} className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:underline" style={{ color: accent }}>
              Ver fase en el diagrama <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </AccordionPanel>
      </article>
    );
  };

  const renderCard = (component: (typeof components)[number], group: GroupId) => {
    const meta = GROUP_META[group];
    const accent = dark ? meta.accentDark : meta.accentLight;
    const soft = dark ? meta.softDark : meta.softLight;
    const open = expandedCards.includes(component.id);
    const favorite = favorites.includes(component.id);
    const Icon = meta.icon;

    return (
      <article key={component.id} className="rounded-xl border transition-colors duration-200 hover:shadow-sm overflow-hidden" style={{ backgroundColor: surface, borderColor: open ? accent : border }}>
        <div className="flex items-start gap-2 p-3.5">
          <button
            type="button"
            className="flex-1 min-w-0 text-left flex items-start gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 rounded-lg"
            onClick={() => toggleCard(component.id)}
            aria-expanded={open}
            aria-controls={`glossary-component-${component.id}`}
          >
            <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: soft }}><Icon className="w-4 h-4" style={{ color: accent }} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-bold leading-snug" style={{ color: primary }}>{component.fullName}</span>
              <span className="block text-[10px] font-mono mt-1 truncate" style={{ color: accent }} title={component.alias}>{component.alias}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => toggleFavorite(component.id)}
            aria-label={`${favorite ? 'Quitar de' : 'Añadir a'} favoritos: ${component.fullName}`}
            aria-pressed={favorite}
            title={favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            className="p-1.5 rounded-md cursor-pointer hover:bg-amber-500/10 focus-visible:outline-2 focus-visible:outline-amber-500"
            style={{ color: favorite ? '#D97706' : secondary }}
          >
            <Star className="w-4 h-4" fill={favorite ? 'currentColor' : 'none'} />
          </button>
          <button type="button" onClick={() => toggleCard(component.id)} aria-label={`${open ? 'Contraer' : 'Desplegar'} ${component.fullName}`} aria-expanded={open} aria-controls={`glossary-component-${component.id}`} className="p-1.5 rounded-md cursor-pointer hover:bg-slate-500/10 focus-visible:outline-2 focus-visible:outline-blue-500" style={{ color: accent }}>
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
        <p className="px-3.5 pb-3 text-xs leading-relaxed" style={{ color: secondary }}>{component.role}</p>
        <AccordionPanel id={`glossary-component-${component.id}`} open={open}>
          <div className="px-3.5 pb-3.5 space-y-3">
            <div className="pt-3 border-t" style={{ borderColor: border }}>
              <p className="text-[12px] leading-relaxed" style={{ color: dark ? '#CBD5E1' : '#334155' }}>{component.definition}</p>
            </div>
            <ul className="space-y-2">
              {component.keyPoints.map((point) => (
                <li key={point} className="flex items-start gap-2 text-[11.5px] leading-relaxed" style={{ color: secondary }}>
                  <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: accent }} />{point}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: border }}>
              <div className="flex items-center gap-1" aria-label="Fases en las que interviene">
                <span className="text-[10px] mr-1" style={{ color: secondary }}>Fases:</span>
                {component.phasesUsed.map((id) => {
                  const phase = PHASES.find((item) => item.id === id)!;
                  return <button key={id} type="button" onClick={() => onOpenPhase(id)} title={`Ir a la fase ${id}: ${phase.title}`} className="w-6 h-6 rounded-md text-[10px] font-mono font-bold cursor-pointer hover:brightness-90 focus-visible:outline-2 focus-visible:outline-blue-500" style={{ backgroundColor: dark ? phase.softBgDark : phase.softBgLight, color: dark ? phase.accentDark : phase.accentLight }}>{id}</button>;
                })}
              </div>
              <span className="text-[10px]" style={{ color: secondary }}>Pulsa un número para ver la fase.</span>
            </div>
          </div>
        </AccordionPanel>
        <div className="flex items-center border-t" style={{ borderColor: border, backgroundColor: dark ? '#0F172A' : '#F8FAFC' }}>
          <button type="button" onClick={() => toggleCard(component.id)} aria-expanded={open} aria-controls={`glossary-component-${component.id}`} className="flex-1 flex items-center justify-between gap-2 px-3.5 py-2 text-[11px] font-semibold cursor-pointer hover:opacity-75" style={{ color: accent }}>
            <span>{open ? 'Ocultar definición' : 'Ver definición y puntos clave'}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
          </button>
          <button type="button" onClick={() => onOpenComponent(component.id)} aria-label={`Localizar ${component.fullName} en el diagrama`} title="Localizar en el diagrama" className="inline-flex items-center gap-1 text-[11px] font-semibold px-3 py-2 border-l cursor-pointer hover:opacity-75" style={{ color: accent, borderColor: border }}>Localizar <ArrowRight className="w-3 h-3" /></button>
        </div>
      </article>
    );
  };

  return (
    <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-[1280px] mx-auto w-full space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: dark ? 'rgba(96,165,250,.14)' : '#EFF6FF' }}><BookOpen className="w-5 h-5 text-blue-600" /></span>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight" style={{ color: primary }}>Glosario de componentes</h2>
              <p className="text-xs mt-0.5" style={{ color: secondary }}>Definiciones de los componentes · 19 términos · 4 familias · 5 fases</p>
            </div>
          </div>
          <p className="text-[13px] max-w-[720px] leading-relaxed" style={{ color: secondary }}>Despliega una familia o un componente para consultar su definición, puntos clave y fases de intervención. Guarda tus favoritos para repasarlos después.</p>
        </div>
        <div className="relative w-full sm:w-[300px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: secondary }} />
          <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setCollapsedSearchGroups([]); }} placeholder="Buscar componente, alias o concepto…" aria-label="Buscar en el glosario" className="w-full rounded-lg border pl-9 pr-9 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-500/40" style={{ backgroundColor: surface, borderColor: border, color: primary }} />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Limpiar búsqueda" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md cursor-pointer" style={{ color: secondary }}><X className="w-4 h-4" /></button>}
        </div>
      </header>

      <div className="rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10 backdrop-blur-md" style={{ backgroundColor: dark ? 'rgba(15,23,42,.95)' : 'rgba(255,255,255,.95)', borderColor: border }}>
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Filtrar glosario por familia">
          <button type="button" onClick={() => setGroupFilter('all')} aria-pressed={groupFilter === 'all'} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer" style={{ backgroundColor: groupFilter === 'all' ? (dark ? '#1E293B' : '#0F172A') : surface, borderColor: groupFilter === 'all' ? (dark ? '#334155' : '#0F172A') : border, color: groupFilter === 'all' ? '#FFFFFF' : secondary }}><Layers className="w-3.5 h-3.5" />Todos <span className="font-mono text-[10px] opacity-75">{components.length}</span></button>
          {GROUP_ORDER.map((id) => {
            const meta = GROUP_META[id];
            const active = groupFilter === id;
            const accent = dark ? meta.accentDark : meta.accentLight;
            return <button key={id} type="button" onClick={() => setGroupFilter(active ? 'all' : id)} aria-pressed={active} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer" style={{ backgroundColor: active ? (dark ? meta.softDark : meta.softLight) : surface, borderColor: active ? accent : border, color: active ? accent : secondary }}><span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent }} />{meta.short}<span className="font-mono text-[10px] opacity-75">{components.filter((component) => component.group === id).length}</span></button>;
          })}
          <button type="button" onClick={() => setOnlyFavorites((value) => !value)} aria-pressed={onlyFavorites} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer" style={{ backgroundColor: onlyFavorites ? (dark ? 'rgba(217,119,6,.14)' : '#FFFBEB') : surface, borderColor: onlyFavorites ? '#D97706' : border, color: onlyFavorites ? '#D97706' : secondary }}><Star className="w-3.5 h-3.5" fill={onlyFavorites ? 'currentColor' : 'none'} />Favoritos <span className="font-mono text-[10px]">{favorites.length}</span></button>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={expandAll} disabled={allExpanded || filtered.length === 0} className="inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-1.5 rounded-md cursor-pointer hover:bg-blue-500/10 disabled:opacity-40 disabled:cursor-not-allowed" style={{ color: dark ? '#93C5FD' : '#2563EB' }}><ChevronsUpDown className="w-3.5 h-3.5" />Expandir todo</button>
          <button type="button" onClick={collapseAll} disabled={expandedCards.length === 0 && expandedGroups.length === 0 && expandedPhases.length === 0 && !phasesOpen} className="inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-1.5 rounded-md cursor-pointer hover:bg-slate-500/10 disabled:opacity-40 disabled:cursor-not-allowed" style={{ color: secondary }}><ChevronsDownUp className="w-3.5 h-3.5" />Contraer todo</button>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ backgroundColor: dark ? 'rgba(37,99,235,.08)' : '#F8FBFF', borderColor: dark ? '#1E3A8A' : '#BFDBFE' }}>
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
        <p className="text-xs leading-relaxed" style={{ color: dark ? '#BFDBFE' : '#1E40AF' }}><strong>Arquitectura de von Neumann:</strong> programa y datos comparten la misma memoria y los mismos buses. El <strong>Reloj</strong> sincroniza las operaciones y el <strong>Secuenciador</strong> ordena el ciclo de cinco fases.</p>
      </div>

      <section aria-label="Definiciones de las cinco fases">
        <button type="button" onClick={() => setPhasesOpen((value) => !value)} aria-expanded={phasesOpen} aria-controls="glossary-phases" className="flex items-center gap-2.5 w-full text-left mb-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 rounded-lg">
          <Activity className="w-4 h-4 text-blue-600" /><h3 className="text-base font-bold" style={{ color: primary }}>Las 5 fases del ciclo</h3>
          <span className="text-[11px]" style={{ color: secondary }}>Despliega una fase para ver su definición</span>
          <ChevronDown className={`w-4 h-4 ml-auto transition-transform duration-200 ${phasesOpen ? 'rotate-180' : ''}`} style={{ color: secondary }} />
        </button>
        <AccordionPanel id="glossary-phases" open={phasesOpen}><div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3 items-start">{PHASES.map(renderPhase)}</div></AccordionPanel>
      </section>

      <div className="flex items-center justify-between gap-2" aria-live="polite"><p className="text-xs" style={{ color: secondary }}><strong style={{ color: primary }}>{filtered.length}</strong> de {components.length} componentes{searching ? ` · Resultados para “${query.trim()}”` : ''}</p><span className="text-[11px] font-mono" style={{ color: secondary }}>{expandedCount} definiciones abiertas</span></div>

      {grouped.map(({ group, items }) => {
        const meta = GROUP_META[group];
        const accent = dark ? meta.accentDark : meta.accentLight;
        const soft = dark ? meta.softDark : meta.softLight;
        const open = searching ? !collapsedSearchGroups.includes(group) : expandedGroups.includes(group);
        const Icon = meta.icon;
        return (
          <section key={group} className="rounded-xl border overflow-hidden" style={{ backgroundColor: dark ? 'rgba(15,23,42,.75)' : 'rgba(255,255,255,.75)', borderColor: border }}>
            <button type="button" onClick={() => { if (searching) setCollapsedSearchGroups((prev) => prev.includes(group) ? prev.filter((id) => id !== group) : [...prev, group]); else toggleGroup(group); }} aria-expanded={open} aria-controls={`glossary-group-${group}`} className="w-full flex items-center gap-3 p-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500" style={{ backgroundColor: open ? soft : 'transparent' }}>
              <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: soft }}><Icon className="w-4 h-4" style={{ color: accent }} /></span>
              <span className="flex-1 min-w-0"><span className="block text-sm font-bold" style={{ color: primary }}>{meta.title} <span className="ml-2 text-[11px] font-mono" style={{ color: accent }}>{items.length} componentes</span></span><span className="block text-xs mt-0.5" style={{ color: secondary }}>{meta.description}</span></span>
              <ChevronDown className={`w-5 h-5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} style={{ color: accent }} />
            </button>
            <AccordionPanel id={`glossary-group-${group}`} open={open}><div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-4 pt-2 items-start">{items.map((component) => renderCard(component, group))}</div></AccordionPanel>
          </section>
        );
      })}

      {grouped.length === 0 && <div className="rounded-xl border p-10 text-center" style={{ backgroundColor: surface, borderColor: border }}><Search className="w-8 h-8 mx-auto mb-3" style={{ color: secondary }} /><p className="text-sm font-semibold mb-1" style={{ color: primary }}>{onlyFavorites && !query ? 'Aún no hay favoritos en esta familia' : `Sin resultados${query ? ` para “${query}”` : ''}`}</p><p className="text-xs mb-4" style={{ color: secondary }}>Prueba con “Reloj”, “Acumulador”, “RD” o “Bus de Datos”.</p><button type="button" onClick={clearFilters} className="text-xs font-semibold px-3 py-2 rounded-lg bg-blue-600 text-white cursor-pointer hover:bg-blue-700">Limpiar filtros</button></div>}

      <footer className="pb-6"><div className="rounded-xl border p-3.5 flex items-center gap-3" style={{ backgroundColor: dark ? '#0F172A' : '#F8FAFC', borderColor: border }}><Gauge className="w-4 h-4 shrink-0" style={{ color: secondary }} /><p className="text-xs leading-relaxed" style={{ color: secondary }}><strong style={{ color: primary }}>Consejo:</strong> tus favoritos y expansiones se guardan en este navegador. Pulsa <kbd className="px-1.5 py-0.5 rounded border font-mono text-[10px]" style={{ borderColor: border }}>Esc</kbd> para volver al diagrama.</p></div></footer>
    </div>
  );
}
