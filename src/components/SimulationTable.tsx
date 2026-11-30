import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsDownUp, ChevronsUpDown, Copy,
  Focus, ListOrdered, Search, X,
} from 'lucide-react';
import { AccordionPanel } from './AccordionPanel';
import { useStoredState } from '../hooks/useStoredState';
import { HARDWARE_COMPONENTS, MicroStep, PHASES, PhaseId, SIMULATOR_STEPS } from '../data/vonNeumannData';

interface SimulationTableProps {
  step: MicroStep;
  dark: boolean;
  onSelectStep: (id: number) => void;
  onSelectPhase: (phase: PhaseId) => void;
  onNextStep: () => void;
  onPrevStep: () => void;
}

const REGISTER_LABELS: Record<string, string> = {
  rcp: 'RCP', riUc: 'RI (UC)', rd: 'RD (RAM)', riRam: 'RI (RAM)', ren: 'REN',
  ac: 'Acumulador', flags: 'Estado', cache: 'Caché', fpu: 'FPU', ramResult: 'RAM[0x0012]',
};

const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function getBusLabel(step: MicroStep) {
  if (step.busUsed === 'internal') return 'Transferencia interna';
  if (step.busUsed === 'bus-addr') return 'Bus de direcciones';
  if (step.busUsed === 'bus-data') return 'Bus de datos';
  if (step.busUsed === 'bus-ctrl') return 'Bus de control';
  return 'Señales de control';
}

export function SimulationTable({ step, dark, onSelectStep, onSelectPhase, onNextStep, onPrevStep }: SimulationTableProps) {
  const [scope, setScope] = useStoredState<'all' | 'current'>('vn-simulation-scope-v2', 'all');
  const [expandedPhases, setExpandedPhases] = useStoredState<PhaseId[]>('vn-simulation-phases-v2', [1]);
  const [expandedSteps, setExpandedSteps] = useStoredState<number[]>('vn-simulation-steps-v2', [1]);
  const [followActive, setFollowActive] = useStoredState<boolean>('vn-simulation-follow-v2', true);
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [copyError, setCopyError] = useState<number | null>(null);
  const [collapsedSearchPhases, setCollapsedSearchPhases] = useState<PhaseId[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRowRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const phase = PHASES.find((item) => item.id === step.phase)!;
  const accent = dark ? phase.accentDark : phase.accentLight;
  const border = dark ? '#263245' : '#E2E8F0';
  const primary = dark ? '#F8FAFC' : '#0F172A';
  const secondary = dark ? '#94A3B8' : '#475569';
  const searching = Boolean(query.trim());

  const matchingSteps = useMemo(() => {
    const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
    return SIMULATOR_STEPS.filter((item) => {
      if (scope === 'current' && item.phase !== step.phase) return false;
      if (!terms.length) return true;
      const origin = HARDWARE_COMPONENTS[item.originId];
      const destination = HARDWARE_COMPONENTS[item.destId];
      const itemPhase = PHASES.find((p) => p.id === item.phase)!;
      const text = normalize([String(item.id), `paso ${item.id}`, item.originLabel, item.destLabel, origin.shortLabel, destination.shortLabel, origin.alias, destination.alias, item.explanation, item.microOrder, item.subSection ?? '', itemPhase.title, getBusLabel(item)].join(' '));
      return terms.every((term) => text.includes(term));
    });
  }, [query, scope, step.phase]);

  const groups = PHASES.map((item) => ({ phase: item, steps: matchingSteps.filter((s) => s.phase === item.id) })).filter(({ steps }) => steps.length > 0);
  const allExpanded = matchingSteps.length > 0 && matchingSteps.every((item) => expandedSteps.includes(item.id) && expandedPhases.includes(item.phase));
  const currentPhaseSteps = SIMULATOR_STEPS.filter((item) => item.phase === step.phase);
  const internalPos = currentPhaseSteps.findIndex((item) => item.id === step.id) + 1;

  useEffect(() => {
    if (!followActive || searching) return;
    setExpandedPhases((prev) => prev.includes(step.phase) ? prev : [...prev, step.phase]);
    setExpandedSteps((prev) => prev.includes(step.id) ? prev : [...prev, step.id]);
    const timer = window.setTimeout(() => {
      const container = scrollRef.current;
      const row = activeRowRef.current;
      if (!container || !row) return;
      const box = container.getBoundingClientRect();
      const rowBox = row.getBoundingClientRect();
      if (rowBox.top < box.top + 8) container.scrollTop += rowBox.top - box.top - 8;
      else if (rowBox.bottom > box.bottom - 8) container.scrollTop += rowBox.bottom - box.bottom + 8;
    }, 300);
    return () => window.clearTimeout(timer);
  }, [step.id, step.phase, followActive, searching, setExpandedPhases, setExpandedSteps]);

  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);

  const togglePhase = (id: PhaseId) => {
    if (searching) {
      setCollapsedSearchPhases((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
      return;
    }
    setExpandedPhases((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
  };

  const toggleStep = (id: number) => setExpandedSteps((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);

  const expandAll = () => {
    setCollapsedSearchPhases([]);
    setExpandedPhases((prev) => [...new Set([...prev, ...groups.map(({ phase: item }) => item.id)])]);
    setExpandedSteps((prev) => [...new Set([...prev, ...matchingSteps.map((item) => item.id)])]);
  };

  const collapseAll = () => {
    setExpandedSteps([]);
    setExpandedPhases([]);
    if (searching) setCollapsedSearchPhases(groups.map(({ phase: item }) => item.id));
  };

  const copyMicroOrder = async (item: MicroStep) => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(item.microOrder);
      else {
        const field = document.createElement('textarea');
        field.value = item.microOrder;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const success = document.execCommand('copy');
        field.remove();
        if (!success) throw new Error('copy failed');
      }
      setCopiedId(item.id);
      setCopyError(null);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopyError(item.id);
    }
  };

  const renderStep = (item: MicroStep, previous: MicroStep | undefined) => {
    const current = item.id === step.id;
    const open = expandedSteps.includes(item.id);
    const itemPhase = PHASES.find((p) => p.id === item.phase)!;
    const itemAccent = dark ? itemPhase.accentDark : itemPhase.accentLight;
    const origin = HARDWARE_COMPONENTS[item.originId];
    const destination = HARDWARE_COMPONENTS[item.destId];
    const showSection = item.subSection && previous?.subSection !== item.subSection;

    return (
      <div key={item.id} ref={current ? activeRowRef : undefined}>
        {showSection && <p className="mx-1 my-2 px-2 py-1.5 rounded-md text-[10px] font-semibold leading-snug border" style={{ color: dark ? '#FCD34D' : '#92400E', backgroundColor: dark ? 'rgba(217,119,6,.12)' : '#FFFBEB', borderColor: dark ? '#78350F' : '#FDE68A' }}>{item.subSection}</p>}
        <article className="rounded-xl border overflow-hidden transition-colors duration-200" style={{ backgroundColor: current ? (dark ? '#172033' : '#FFFFFF') : dark ? '#0F172A' : '#F8FAFC', borderColor: current ? itemAccent : border }}>
          <div className="flex items-start gap-1 px-2 pt-2">
            <button
              type="button"
              onClick={() => {
                if (!current) onSelectStep(item.id);
                toggleStep(item.id);
              }}
              aria-expanded={open}
              aria-controls={`simulation-step-${item.id}`}
              className="flex-1 min-w-0 text-left cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold" style={{ backgroundColor: current ? itemPhase.accentLight : dark ? '#1E293B' : '#E2E8F0', color: current ? '#FFFFFF' : secondary }}>Paso {item.id}</span>
                {current && <span className="text-[10px] font-semibold" style={{ color: itemAccent }}>En el diagrama</span>}
                <ChevronDown className={`w-3.5 h-3.5 ml-auto shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} style={{ color: current ? itemAccent : secondary }} />
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[10px] font-semibold pb-2">
                <span className="rounded px-1.5 py-0.5" style={{ color: dark ? '#7DD3FC' : '#0369A1', backgroundColor: dark ? 'rgba(14,165,233,.12)' : '#F0F9FF' }}>{origin.shortLabel}</span>
                <ArrowRight className="w-3 h-3 shrink-0" style={{ color: secondary }} />
                <span className="rounded px-1.5 py-0.5" style={{ color: dark ? '#6EE7B7' : '#047857', backgroundColor: dark ? 'rgba(16,185,129,.12)' : '#ECFDF5' }}>{destination.shortLabel}</span>
              </div>
            </button>
            <button type="button" onClick={() => onSelectStep(item.id)} title={`Mostrar paso ${item.id} en el diagrama`} aria-label={`Mostrar paso ${item.id} en el diagrama`} className="p-1.5 rounded-md cursor-pointer hover:bg-blue-500/10 focus-visible:outline-2 focus-visible:outline-blue-500" style={{ color: current ? itemAccent : secondary }}><Focus className="w-3.5 h-3.5" /></button>
          </div>
          <AccordionPanel id={`simulation-step-${item.id}`} open={open}>
            <div className="px-3 pb-3 space-y-2.5">
              <div className="border-t pt-2.5" style={{ borderColor: border }}><p className="text-[11px] leading-relaxed" style={{ color: primary }}>{item.explanation}</p></div>
              <div className="rounded-lg border p-2" style={{ backgroundColor: dark ? '#090E1A' : '#FFFFFF', borderColor: border }}>
                <div className="flex items-center justify-between gap-2 mb-1"><span className="text-[9px] font-mono uppercase tracking-wide" style={{ color: secondary }}>Microorden</span><button type="button" onClick={() => void copyMicroOrder(item)} aria-label={`Copiar microorden del paso ${item.id}`} className="inline-flex items-center gap-1 text-[10px] cursor-pointer hover:underline" style={{ color: copiedId === item.id ? '#059669' : itemAccent }}>{copiedId === item.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}{copiedId === item.id ? 'Copiada' : 'Copiar'}</button></div>
                <code className="text-[10px] leading-relaxed break-words block" style={{ color: itemAccent }}>{item.microOrder}</code>
                {copyError === item.id && <p role="status" className="text-[10px] mt-1 text-amber-600">No se pudo copiar. Selecciona la microorden para copiarla manualmente.</p>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5"><span className="text-[10px]" style={{ color: secondary }}>Vía:</span><span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md" style={{ backgroundColor: dark ? '#1E293B' : '#E2E8F0', color: primary }}>{getBusLabel(item)}</span></div>
              {item.state.changed.length > 0 && <div><p className="text-[10px] mb-1" style={{ color: secondary }}>Registros modificados</p><div className="flex flex-wrap gap-1">{item.state.changed.map((key) => <span key={key} className="text-[10px] font-mono px-1.5 py-0.5 rounded-md border" style={{ color: itemAccent, borderColor: itemAccent, backgroundColor: dark ? itemPhase.softBgDark : itemPhase.softBgLight }}>{REGISTER_LABELS[key] ?? key}: {String(item.state[key as keyof typeof item.state])}</span>)}</div></div>}
              <div className="text-[10px] space-y-1 border-t pt-2" style={{ borderColor: border, color: secondary }}><p><strong style={{ color: primary }}>Origen:</strong> {item.originLabel}</p><p><strong style={{ color: primary }}>Destino:</strong> {item.destLabel}</p></div>
              {(() => {
                const stepIdx = SIMULATOR_STEPS.findIndex((s) => s.id === item.id);
                const prevItem = stepIdx > 0 ? SIMULATOR_STEPS[stepIdx - 1] : SIMULATOR_STEPS[SIMULATOR_STEPS.length - 1];
                const nextItem = stepIdx < SIMULATOR_STEPS.length - 1 ? SIMULATOR_STEPS[stepIdx + 1] : SIMULATOR_STEPS[0];
                const nextChangesPhase = nextItem.phase !== item.phase;
                const nextLabel = stepIdx === SIMULATOR_STEPS.length - 1
                  ? 'Reiniciar (Paso 1)'
                  : nextChangesPhase
                  ? `Siguiente (Fase ${nextItem.phase} · Paso ${nextItem.id})`
                  : `Siguiente paso (${nextItem.id})`;
                return (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: border }}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectStep(prevItem.id);
                        setExpandedPhases((prev) => prev.includes(prevItem.phase) ? prev : [...prev, prevItem.phase]);
                        setExpandedSteps((prev) => prev.includes(prevItem.id) ? prev : [...prev, prevItem.id]);
                      }}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-md border cursor-pointer hover:opacity-80"
                      style={{ borderColor: border, color: secondary, backgroundColor: dark ? '#0F172A' : '#FFFFFF' }}
                      aria-label={`Ir al paso anterior (${prevItem.id})`}
                    >
                      <ArrowLeft className="w-3 h-3" />
                      Paso {prevItem.id}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectStep(nextItem.id);
                        setExpandedPhases((prev) => prev.includes(nextItem.phase) ? prev : [...prev, nextItem.phase]);
                        setExpandedSteps((prev) => prev.includes(nextItem.id) ? prev : [...prev, nextItem.id]);
                      }}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-md text-white cursor-pointer hover:opacity-90"
                      style={{ backgroundColor: itemPhase.accentLight }}
                      aria-label={`Ir al siguiente paso (${nextItem.id})`}
                    >
                      <span>{nextLabel}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })()}
            </div>
          </AccordionPanel>
        </article>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="px-4 py-3 border-b shrink-0 space-y-2.5" style={{ borderColor: border }}>
        <div className="flex items-center justify-between gap-2"><h2 className="text-[13px] font-bold flex items-center gap-1.5" style={{ color: primary }}><ListOrdered className="w-4 h-4" style={{ color: accent }} />Tabla de simulación</h2><span className="text-[10px] font-mono" style={{ color: secondary }} aria-live="polite">{matchingSteps.length} / {SIMULATOR_STEPS.length} pasos</span></div>
        <div className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5" style={{ borderColor: border, backgroundColor: dark ? '#0B1120' : '#F8FAFC' }}>
          <div className="min-w-0">
            <span className="block text-[10px] font-mono font-bold truncate" style={{ color: accent }}>Paso interno {internalPos}/{currentPhaseSteps.length} · Fase {step.phase}</span>
            <span className="block text-[9.5px] truncate" style={{ color: secondary }}>Global: Paso {step.id} de {SIMULATOR_STEPS.length}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button type="button" onClick={onPrevStep} title="Paso interno anterior" aria-label="Paso interno anterior en la tabla" className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md border text-[10px] font-semibold cursor-pointer hover:opacity-80" style={{ borderColor: border, color: secondary, backgroundColor: dark ? '#111827' : '#FFFFFF' }}><ChevronLeft className="w-3 h-3" />Ant.</button>
            <button type="button" onClick={onNextStep} title="Siguiente paso interno" aria-label="Siguiente paso interno en la tabla" className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-md text-[10px] font-semibold text-white cursor-pointer hover:opacity-90" style={{ backgroundColor: phase.accentLight }}>Siguiente<ChevronRight className="w-3 h-3" /></button>
          </div>
        </div>
        <div className="relative"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style={{ color: secondary }} /><input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setCollapsedSearchPhases([]); }} placeholder="Buscar paso, componente o microorden…" aria-label="Buscar en la tabla de simulación" className="w-full rounded-lg border pl-8 pr-8 py-2 text-[11px] outline-none focus:ring-2 focus:ring-blue-500/40" style={{ color: primary, backgroundColor: dark ? '#0B1120' : '#F8FAFC', borderColor: border }} />{query && <button type="button" onClick={() => setQuery('')} aria-label="Limpiar búsqueda de pasos" className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 cursor-pointer" style={{ color: secondary }}><X className="w-3.5 h-3.5" /></button>}</div>
        <div className="flex items-center justify-between gap-2"><button type="button" onClick={() => setScope((prev) => prev === 'all' ? 'current' : 'all')} aria-pressed={scope === 'all'} className="text-[10px] font-semibold px-2 py-1 rounded-md border cursor-pointer" style={{ color: scope === 'all' ? (dark ? '#93C5FD' : '#2563EB') : secondary, borderColor: scope === 'all' ? (dark ? '#2563EB' : '#93C5FD') : border, backgroundColor: scope === 'all' ? (dark ? 'rgba(37,99,235,.15)' : '#EFF6FF') : 'transparent' }}>{scope === 'all' ? 'Todas las fases' : `Solo fase ${step.phase}`}</button><div className="flex items-center gap-1"><button type="button" onClick={expandAll} disabled={allExpanded || matchingSteps.length === 0} className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-1 rounded-md cursor-pointer hover:bg-blue-500/10 disabled:opacity-40 disabled:cursor-not-allowed" style={{ color: dark ? '#93C5FD' : '#2563EB' }}><ChevronsUpDown className="w-3 h-3" />Expandir todo</button><button type="button" onClick={collapseAll} disabled={expandedSteps.length === 0 && expandedPhases.length === 0 && !searching} className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-1 rounded-md cursor-pointer hover:bg-slate-500/10 disabled:opacity-40 disabled:cursor-not-allowed" style={{ color: secondary }}><ChevronsDownUp className="w-3 h-3" />Contraer todo</button></div></div>
        <label className="flex items-center gap-2 text-[10px] cursor-pointer" style={{ color: secondary }}><input type="checkbox" checked={followActive} onChange={(event) => setFollowActive(event.target.checked)} className="accent-blue-600 w-3.5 h-3.5 cursor-pointer" />Seguir y desplegar el paso activo durante la simulación</label>
      </div>
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-2.5">
        {groups.map(({ phase: itemPhase, steps }) => {
          const currentPhase = itemPhase.id === step.phase;
          const itemAccent = dark ? itemPhase.accentDark : itemPhase.accentLight;
          const open = searching ? !collapsedSearchPhases.includes(itemPhase.id) : expandedPhases.includes(itemPhase.id);
          return (
            <section key={itemPhase.id} className="rounded-xl border overflow-hidden" style={{ borderColor: currentPhase ? itemAccent : border }}>
              <div className="flex items-center gap-1 pr-2" style={{ backgroundColor: currentPhase ? (dark ? itemPhase.softBgDark : itemPhase.softBgLight) : dark ? '#111827' : '#F8FAFC' }}>
                <button type="button" onClick={() => togglePhase(itemPhase.id)} aria-expanded={open} aria-controls={`simulation-phase-${itemPhase.id}`} className="flex-1 min-w-0 flex items-center gap-2 p-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 rounded-lg"><span className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-mono font-bold shrink-0" style={{ backgroundColor: itemPhase.accentLight, color: '#FFFFFF' }}>{itemPhase.id}</span><span className="min-w-0 flex-1"><span className="block text-[11px] font-bold leading-snug" style={{ color: primary }}>{itemPhase.title.replace(/^\d+\.\s*/, '')}</span><span className="block text-[9px] font-mono mt-0.5" style={{ color: secondary }}>{itemPhase.code} · {steps.length} pasos{currentPhase ? ' · Activa' : ''}</span></span><ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} style={{ color: itemAccent }} /></button>
                <button type="button" onClick={() => { onSelectPhase(itemPhase.id); setExpandedPhases((prev) => prev.includes(itemPhase.id) ? prev : [...prev, itemPhase.id]); }} title={`Ir al inicio de la fase ${itemPhase.id}`} aria-label={`Ir al inicio de la fase ${itemPhase.id}`} className="p-1.5 rounded-md cursor-pointer hover:bg-blue-500/10" style={{ color: itemAccent }}><Focus className="w-3.5 h-3.5" /></button>
              </div>
              <AccordionPanel id={`simulation-phase-${itemPhase.id}`} open={open}><div className="px-2 pb-2 pt-2 space-y-2"><p className="text-[10px] leading-relaxed px-1 pb-1" style={{ color: secondary }}>{itemPhase.summary}</p>{steps.map((item, index) => renderStep(item, index ? steps[index - 1] : undefined))}</div></AccordionPanel>
            </section>
          );
        })}
        {groups.length === 0 && <div className="rounded-xl border p-6 text-center" style={{ borderColor: border }}><Search className="w-6 h-6 mx-auto mb-2" style={{ color: secondary }} /><p className="text-xs font-semibold" style={{ color: primary }}>No se encontraron pasos</p><p className="text-[11px] mt-1 mb-3" style={{ color: secondary }}>Prueba con “Acumulador”, “Lectura” o un número de paso.</p><button type="button" onClick={() => { setQuery(''); setScope('all'); }} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 text-white cursor-pointer">Limpiar filtros</button></div>}
      </div>
    </div>
  );
}
