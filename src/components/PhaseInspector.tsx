import { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, Cpu, Layers, ListOrdered, PanelRightClose, PanelRightOpen, Sparkles } from 'lucide-react';
import { ComponentId, HARDWARE_COMPONENTS, MicroStep, PHASES, PhaseId, SIMULATOR_STEPS } from '../data/vonNeumannData';
import { SimulationTable } from './SimulationTable';
import { AccordionPanel } from './AccordionPanel';
import { useStoredState } from '../hooks/useStoredState';

interface PhaseInspectorProps {
  step: MicroStep;
  onSelectStep: (stepId: number) => void;
  onSelectPhase: (phase: PhaseId) => void;
  onNextStep: () => void;
  onPrevStep: () => void;
  onSelectComponent?: (id: ComponentId) => void;
  onOpenDefinitions?: () => void;
  selectedComponent: ComponentId | null;
  dark: boolean;
}

type InspectorTab = 'simulator' | 'hardware';

const REGISTER_ITEMS = [
  { key: 'rcp', label: 'RCP (UC)' }, { key: 'riUc', label: 'Reg. Inst (UC)' },
  { key: 'rd', label: 'RD (RAM)' }, { key: 'riRam', label: 'RI (RAM)' },
  { key: 'ren', label: 'Reg. Entrada' }, { key: 'ac', label: 'Acumulador' },
  { key: 'flags', label: 'Reg. Estado' }, { key: 'cache', label: 'Caché L1' },
  { key: 'fpu', label: 'FPU' }, { key: 'ramResult', label: 'RAM[0x0012]' },
] as const;

const GROUPS = [
  { id: 'UC', title: 'UC · Unidad de Control', color: '#2563EB', darkColor: '#93C5FD' },
  { id: 'UAL', title: 'UAL · Unidad Aritmético-Lógica', color: '#059669', darkColor: '#6EE7B7' },
  { id: 'RAM', title: 'RAM · Memoria Principal', color: '#D97706', darkColor: '#FBBF24' },
  { id: 'BUS', title: 'Buses del Sistema', color: '#7C3AED', darkColor: '#A78BFA' },
] as const;

export function PhaseInspector({ step, onSelectStep, onSelectPhase, onNextStep, onPrevStep, onSelectComponent, onOpenDefinitions, selectedComponent, dark }: PhaseInspectorProps) {
  const [tab, setTab] = useState<InspectorTab>('simulator');
  const [collapsed, setCollapsed] = useStoredState<boolean>('vn-inspector-collapsed-v2', false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['UC', 'UAL', 'RAM', 'BUS']);

  useEffect(() => {
    if (selectedComponent) {
      setTab('hardware');
      setCollapsed(false);
    }
  }, [selectedComponent, setCollapsed]);

  const phase = PHASES.find((p) => p.id === step.phase)!;
  const accent = dark ? phase.accentDark : phase.accentLight;
  const changed = new Set(step.state.changed);
  const inspectedComponent = HARDWARE_COMPONENTS[selectedComponent ?? step.destId];
  const border = dark ? '#263245' : '#E2E8F0';
  const primary = dark ? '#F8FAFC' : '#0F172A';
  const secondary = dark ? '#94A3B8' : '#475569';

  return (
    <aside className={`w-full shrink-0 border-t lg:border-t-0 lg:border-l flex flex-col overflow-hidden transition-[width] duration-200 ${collapsed ? 'lg:w-12' : 'lg:w-[404px] xl:w-[432px]'} ${dark ? 'bg-[#0F172A] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`} aria-label="Inspector del simulador">
      {collapsed ? (
        <div className="flex lg:flex-col items-center gap-2 p-2">
          <button type="button" onClick={() => setCollapsed(false)} title="Desplegar tabla de simulación" aria-label="Desplegar tabla de simulación" aria-expanded={false} className="p-2 rounded-lg cursor-pointer hover:bg-blue-500/10 focus-visible:outline-2 focus-visible:outline-blue-500" style={{ color: dark ? '#93C5FD' : '#2563EB' }}><PanelRightOpen className="w-4 h-4" /></button>
          <button type="button" onClick={() => setCollapsed(false)} className="text-xs font-semibold cursor-pointer lg:[writing-mode:vertical-rl]" style={{ color: secondary }}>Tabla de simulación</button>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md lg:mt-1" style={{ color: accent, backgroundColor: dark ? phase.softBgDark : phase.softBgLight }}>{step.id}/40</span>
        </div>
      ) : (
        <>
          <div className={`px-4 py-3 border-b shrink-0 ${dark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-100 bg-slate-50/70'}`}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>5 Fases del Ciclo</span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={onPrevStep} title="Paso interno anterior (←)" aria-label="Paso interno anterior" className="p-1 rounded-md border cursor-pointer hover:bg-slate-500/10 focus-visible:outline-2 focus-visible:outline-blue-500" style={{ borderColor: border, color: secondary }}><ChevronLeft className="w-3.5 h-3.5" /></button>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: dark ? phase.softBgDark : phase.softBgLight, color: accent }}>Paso {step.id} / {SIMULATOR_STEPS.length}</span>
                <button type="button" onClick={onNextStep} title="Siguiente paso interno (→)" aria-label="Siguiente paso interno" className="p-1 rounded-md border cursor-pointer hover:bg-slate-500/10 focus-visible:outline-2 focus-visible:outline-blue-500" style={{ borderColor: border, color: accent }}><ChevronRight className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setCollapsed(true)} title="Plegar inspector y ampliar el diagrama" aria-label="Plegar inspector" aria-expanded={true} className="p-1.5 rounded-md cursor-pointer hover:bg-slate-500/10 focus-visible:outline-2 focus-visible:outline-blue-500" style={{ color: secondary }}><PanelRightClose className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1.5" aria-label="Seleccionar fase del ciclo">
              {PHASES.map((item) => {
                const current = item.id === step.phase;
                const itemAccent = dark ? item.accentDark : item.accentLight;
                return <button key={item.id} type="button" onClick={() => onSelectPhase(item.id)} aria-pressed={current} title={item.title} className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 ${current ? (dark ? 'bg-slate-800/90 shadow-sm' : 'bg-white shadow-sm') : (dark ? 'bg-slate-900/40 border-slate-800 hover:border-slate-700' : 'bg-slate-50 border-slate-200/80 hover:border-slate-300')}`} style={{ borderColor: current ? itemAccent : undefined }}><span className="text-xs font-mono font-bold" style={{ color: current ? itemAccent : undefined }}>{item.id}</span><span className={`text-[10px] font-mono leading-tight ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{item.code}</span></button>;
              })}
            </div>
            <div className={`mt-3 grid grid-cols-2 gap-1 p-1 rounded-lg border ${dark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200/80'}`} aria-label="Vistas del inspector">
              <button type="button" onClick={() => setTab('simulator')} aria-pressed={tab === 'simulator'} className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${tab === 'simulator' ? (dark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900 shadow-2xs') : (dark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')}`}><ListOrdered className="w-3.5 h-3.5" />Tabla Simulador</button>
              <button type="button" onClick={() => setTab('hardware')} aria-pressed={tab === 'hardware'} className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${tab === 'hardware' ? (dark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900 shadow-2xs') : (dark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')}`}><Cpu className="w-3.5 h-3.5" />UC · UAL · RAM</button>
            </div>
          </div>

          {tab === 'simulator' ? <SimulationTable step={step} dark={dark} onSelectStep={onSelectStep} onSelectPhase={onSelectPhase} onNextStep={onNextStep} onPrevStep={onPrevStep} /> : (
            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-4">
              <div className="rounded-xl border p-3.5" style={{ borderColor: border, backgroundColor: dark ? '#111827' : '#F8FAFC' }}>
                <div className="flex items-center justify-between gap-2 mb-1.5"><div className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} /><span className="text-xs font-bold">{inspectedComponent.fullName}</span></div><span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: dark ? phase.softBgDark : phase.softBgLight, color: accent }}>{inspectedComponent.group}</span></div>
                <p className="text-xs leading-relaxed" style={{ color: secondary }}>{inspectedComponent.definition}</p>
                {onOpenDefinitions && <button type="button" onClick={onOpenDefinitions} className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold cursor-pointer hover:underline" style={{ color: accent }}><BookOpen className="w-3.5 h-3.5" />Abrir glosario completo</button>}
              </div>
              <div><div className="flex items-center justify-between mb-2"><div className="flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" style={{ color: accent }} /><span className="text-xs font-semibold">Estado en vivo (Paso {step.id})</span></div><span className="text-[10px]" style={{ color: secondary }}>Resaltado = actualizado</span></div><div className="grid grid-cols-2 gap-2">{REGISTER_ITEMS.map((item) => { const isChanged = changed.has(item.key); return <div key={item.key} className="rounded-lg border px-2.5 py-2" style={{ borderColor: isChanged ? accent : border, backgroundColor: isChanged ? (dark ? '#172033' : '#FFFFFF') : dark ? '#111827' : '#F8FAFC' }}><span className="text-[10px] font-mono font-semibold" style={{ color: secondary }}>{item.label}</span><div className="mt-0.5 text-[11px] font-mono font-semibold truncate" style={{ color: isChanged ? accent : primary }} title={step.state[item.key]}>{step.state[item.key]}</div></div>; })}</div></div>
              <div className="space-y-2"><span className="text-xs font-semibold block">Elementos que interactúan en el ciclo</span>{GROUPS.map((group) => { const open = expandedGroups.includes(group.id); const groupAccent = dark ? group.darkColor : group.color; return <section key={group.id} className="rounded-lg border overflow-hidden" style={{ borderColor: border }}><button type="button" onClick={() => setExpandedGroups((prev) => prev.includes(group.id) ? prev.filter((id) => id !== group.id) : [...prev, group.id])} aria-expanded={open} aria-controls={`inspector-group-${group.id}`} className="w-full flex items-center justify-between gap-2 p-2.5 text-left text-[11px] font-bold cursor-pointer" style={{ color: groupAccent, backgroundColor: dark ? '#111827' : '#F8FAFC' }}>{group.title}<ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} /></button><AccordionPanel id={`inspector-group-${group.id}`} open={open}><div className="flex flex-wrap gap-1.5 p-2.5">{Object.values(HARDWARE_COMPONENTS).filter((component) => component.group === group.id).map((component) => <button type="button" key={component.id} onClick={() => onSelectComponent?.(component.id)} className="text-[10px] font-mono px-2 py-1 rounded border cursor-pointer hover:brightness-95" style={{ borderColor: selectedComponent === component.id ? groupAccent : border, color: selectedComponent === component.id ? groupAccent : secondary, backgroundColor: dark ? '#0F172A' : '#FFFFFF' }}>{component.shortLabel}</button>)}</div></AccordionPanel></section>; })}</div>
            </div>
          )}
          {onOpenDefinitions && <div className="shrink-0 border-t px-4 py-2" style={{ borderColor: border }}><button type="button" onClick={onOpenDefinitions} className="w-full flex items-center justify-between text-[11px] font-semibold cursor-pointer hover:underline" style={{ color: dark ? '#93C5FD' : '#2563EB' }}><span className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5" />Consultar glosario de componentes</span><span>19 términos →</span></button></div>}
        </>
      )}
    </aside>
  );
}
