import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Layers,
  ListOrdered,
  Sparkles,
} from 'lucide-react';
import {
  ComponentId,
  HARDWARE_COMPONENTS,
  MicroStep,
  PHASES,
  PhaseId,
  SIMULATOR_STEPS,
} from '../data/vonNeumannData';

interface PhaseInspectorProps {
  step: MicroStep;
  onSelectStep: (stepId: number) => void;
  onSelectPhase: (phase: PhaseId) => void;
  selectedComponent: ComponentId | null;
  dark: boolean;
}

type InspectorTab = 'simulator' | 'hardware';

export const PhaseInspector: React.FC<PhaseInspectorProps> = ({
  step,
  onSelectStep,
  onSelectPhase,
  selectedComponent,
  dark,
}) => {
  const [tab, setTab] = useState<InspectorTab>('simulator');
  const [showAllSteps, setShowAllSteps] = useState<boolean>(false);
  const activeStepRef = useRef<HTMLButtonElement | null>(null);

  const phase = PHASES.find((p) => p.id === step.phase)!;
  const accent = dark ? phase.accentDark : phase.accentLight;
  const changed = new Set(step.state.changed);

  const visibleSteps = showAllSteps
    ? SIMULATOR_STEPS
    : SIMULATOR_STEPS.filter((s) => s.phase === step.phase);

  useEffect(() => {
    if (tab === 'simulator' && activeStepRef.current) {
      activeStepRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [step.id, tab, showAllSteps]);

  const registerItems = [
    { key: 'rcp', label: 'RCP (UC)', value: step.state.rcp },
    { key: 'riUc', label: 'Reg. Inst (UC)', value: step.state.riUc },
    { key: 'rd', label: 'RD (RAM)', value: step.state.rd },
    { key: 'riRam', label: 'RI (RAM)', value: step.state.riRam },
    { key: 'ren', label: 'Reg. Entrada', value: step.state.ren },
    { key: 'ac', label: 'Acumulador', value: step.state.ac },
    { key: 'flags', label: 'Reg. Estado', value: step.state.flags },
    { key: 'cache', label: 'Caché L1', value: step.state.cache },
    { key: 'fpu', label: 'FPU', value: step.state.fpu },
    { key: 'ramResult', label: 'RAM[0x0012]', value: step.state.ramResult },
  ];

  const inspectedComponent = selectedComponent
    ? HARDWARE_COMPONENTS[selectedComponent]
    : HARDWARE_COMPONENTS[step.destId];

  return (
    <aside
      className={`w-full lg:w-[404px] xl:w-[432px] shrink-0 border-t lg:border-t-0 lg:border-l flex flex-col overflow-hidden ${
        dark
          ? 'bg-[#0F172A] border-slate-800 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      {/* Top 5-Phase Selector Bar */}
      <div
        className={`px-4 py-3 border-b ${
          dark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-100 bg-slate-50/70'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span
            className={`text-[11px] font-semibold uppercase tracking-wider ${
              dark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            5 Fases del Ciclo
          </span>
          <span
            className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full"
            style={{
              backgroundColor: dark ? phase.softBgDark : phase.softBgLight,
              color: accent,
            }}
          >
            Paso {step.id} / {SIMULATOR_STEPS.length}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {PHASES.map((p) => {
            const isCurrent = p.id === step.phase;
            const pAccent = dark ? p.accentDark : p.accentLight;
            return (
              <button
                key={p.id}
                onClick={() => onSelectPhase(p.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border text-center transition-all cursor-pointer ${
                  isCurrent
                    ? dark
                      ? 'bg-slate-800/90 shadow-sm'
                      : 'bg-white shadow-sm'
                    : dark
                    ? 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                    : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'
                }`}
                style={{ borderColor: isCurrent ? pAccent : undefined }}
                title={p.title}
              >
                <span
                  className="text-xs font-mono font-bold"
                  style={{ color: isCurrent ? pAccent : undefined }}
                >
                  {p.id}
                </span>
                <span
                  className={`text-[10px] font-mono leading-tight ${
                    dark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {p.code}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sub-tabs: Simulador Tabla vs Elementos Hardware */}
        <div
          className={`mt-3 grid grid-cols-2 gap-1 p-1 rounded-lg border ${
            dark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200/80'
          }`}
        >
          <button
            onClick={() => setTab('simulator')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              tab === 'simulator'
                ? dark
                  ? 'bg-slate-800 text-white'
                  : 'bg-white text-slate-900 shadow-2xs'
                : dark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Tabla Simulador</span>
          </button>
          <button
            onClick={() => setTab('hardware')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              tab === 'hardware'
                ? dark
                  ? 'bg-slate-800 text-white'
                  : 'bg-white text-slate-900 shadow-2xs'
                : dark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>UC · UAL · RAM</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      {tab === 'simulator' ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Active Phase Summary & Filter */}
          <div
            className={`px-4 py-3 border-b shrink-0 ${
              dark ? 'border-slate-800 bg-slate-900/30' : 'border-slate-100 bg-white'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[13px] font-bold tracking-tight leading-snug" style={{ color: accent }}>
                  {phase.tableTitle}
                </h2>
                <p
                  className={`mt-1 text-[11.5px] leading-relaxed ${
                    dark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {phase.summary}
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between">
              <span
                className={`text-[10.5px] font-mono font-semibold uppercase tracking-wide ${
                  dark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Origen → Destino ({visibleSteps.length} pasos)
              </span>
              <button
                onClick={() => setShowAllSteps((v) => !v)}
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                  showAllSteps
                    ? dark
                      ? 'bg-blue-500/20 border-blue-400/50 text-blue-300'
                      : 'bg-blue-50 border-blue-200 text-blue-700'
                    : dark
                    ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {showAllSteps ? 'Solo fase actual' : 'Ver tabla completa (40)'}
              </button>
            </div>
          </div>

          {/* Interactive Step-by-Step Table List */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2">
            {visibleSteps.map((s, idx) => {
              const isCurrent = s.id === step.id;
              const sPhase = PHASES.find((p) => p.id === s.phase)!;
              const sAccent = dark ? sPhase.accentDark : sPhase.accentLight;
              const prevStep = idx > 0 ? visibleSteps[idx - 1] : null;
              const showPhaseHeader = showAllSteps && (!prevStep || prevStep.phase !== s.phase);
              const showSubSection =
                s.subSection && (!prevStep || prevStep.subSection !== s.subSection);

              return (
                <React.Fragment key={s.id}>
                  {showPhaseHeader && (
                    <div
                      className={`pt-2 pb-1 px-1 text-[10.5px] font-mono font-bold uppercase tracking-wider ${
                        dark ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {sPhase.tableTitle}
                    </div>
                  )}
                  {showSubSection && (
                    <div
                      className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold tracking-wide border ${
                        dark
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      {s.subSection}
                    </div>
                  )}

                  <button
                    ref={isCurrent ? activeStepRef : null}
                    onClick={() => onSelectStep(s.id)}
                    className={`w-full text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                      isCurrent
                        ? dark
                          ? 'bg-slate-800/95 shadow-md'
                          : 'bg-white shadow-sm'
                        : dark
                        ? 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                        : 'bg-slate-50/75 border-slate-200/80 hover:border-slate-300 hover:bg-white'
                    }`}
                    style={{
                      borderColor: isCurrent ? sAccent : undefined,
                      boxShadow: isCurrent ? `0 0 0 1px ${sAccent}40` : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold"
                        style={{
                          backgroundColor: isCurrent
                            ? sPhase.accentLight
                            : dark
                            ? '#1E293B'
                            : '#E2E8F0',
                          color: isCurrent ? '#FFFFFF' : dark ? '#CBD5E1' : '#334155',
                        }}
                      >
                        Paso {s.id}
                      </span>
                      <span
                        className={`text-[10px] font-mono truncate ${
                          dark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {s.microOrder}
                      </span>
                    </div>

                    {/* Origen -> Destino badges */}
                    <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono font-semibold mb-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          dark
                            ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                            : 'bg-sky-50 text-sky-800 border border-sky-200'
                        }`}
                      >
                        {s.originLabel}
                      </span>
                      <ArrowRight className="w-3 h-3 shrink-0 opacity-65" />
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          dark
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {s.destLabel}
                      </span>
                    </div>

                    <p
                      className={`text-[11.5px] leading-snug ${
                        isCurrent
                          ? dark
                            ? 'text-slate-100'
                            : 'text-slate-800'
                          : dark
                          ? 'text-slate-400'
                          : 'text-slate-600'
                      }`}
                    >
                      {s.explanation}
                    </p>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Selected / Active Hardware Element Info */}
          <div
            className={`rounded-xl border p-3.5 ${
              dark
                ? 'bg-slate-900/80 border-slate-800'
                : 'bg-slate-50/90 border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" style={{ color: accent }} />
                <span className="text-xs font-bold">{inspectedComponent.fullName}</span>
              </div>
              <span
                className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: dark ? phase.softBgDark : phase.softBgLight,
                  color: accent,
                }}
              >
                {inspectedComponent.group}
              </span>
            </div>
            <p
              className={`text-xs leading-relaxed ${
                dark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {inspectedComponent.role}
            </p>
          </div>

          {/* All Live Registers & Units */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" style={{ color: accent }} />
                <span className="text-xs font-semibold">
                  Estado en vivo (Paso {step.id})
                </span>
              </div>
              <span
                className={`text-[10.5px] ${
                  dark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Resaltado = actualizado
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {registerItems.map((item) => {
                const isChanged = changed.has(item.key);
                return (
                  <div
                    key={item.key}
                    className={`rounded-lg border px-2.5 py-2 ${
                      isChanged
                        ? dark
                          ? 'bg-slate-800/80'
                          : 'bg-white shadow-xs'
                        : dark
                        ? 'bg-slate-900/50 border-slate-800'
                        : 'bg-slate-50/70 border-slate-200/80'
                    }`}
                    style={{ borderColor: isChanged ? accent : undefined }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10px] font-mono font-semibold ${
                          dark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {item.label}
                      </span>
                      {isChanged && (
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: accent }}
                        />
                      )}
                    </div>
                    <div
                      className="mt-0.5 text-[11px] font-mono font-semibold truncate"
                      style={{ color: isChanged ? accent : undefined }}
                      title={item.value}
                    >
                      {item.value}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Complete Inventory Checklist of UC, UAL & RAM elements */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold block">
              Elementos que interactúan en el ciclo
            </span>

            <div
              className={`rounded-lg border p-3 ${
                dark ? 'bg-blue-950/20 border-blue-900/50' : 'bg-blue-50/60 border-blue-200/80'
              }`}
            >
              <div className={`text-[11px] font-bold mb-1.5 ${dark ? 'text-blue-300' : 'text-blue-800'}`}>
                UC · Unidad de Control
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Reloj (CLK)', 'Secuenciador', 'Decodificador', 'Microprograma / Microórdenes', 'Registro de Instrucción', 'Contador de Programa (RCP)'].map((el) => (
                  <span
                    key={el}
                    className={`text-[10.5px] font-mono px-2 py-0.5 rounded border ${
                      dark
                        ? 'bg-slate-900/80 border-blue-800/60 text-blue-200'
                        : 'bg-white border-blue-200 text-blue-900'
                    }`}
                  >
                    {el}
                  </span>
                ))}
              </div>
            </div>

            <div
              className={`rounded-lg border p-3 ${
                dark ? 'bg-emerald-950/20 border-emerald-900/50' : 'bg-emerald-50/60 border-emerald-200/80'
              }`}
            >
              <div className={`text-[11px] font-bold mb-1.5 ${dark ? 'text-emerald-300' : 'text-emerald-800'}`}>
                UAL / ALU · Unidad Aritmético-Lógica
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['FPU', 'Circuito Operacional', 'Registro de Estado', 'Registros de Entrada', 'Caché', 'Acumulador'].map((el) => (
                  <span
                    key={el}
                    className={`text-[10.5px] font-mono px-2 py-0.5 rounded border ${
                      dark
                        ? 'bg-slate-900/80 border-emerald-800/60 text-emerald-200'
                        : 'bg-white border-emerald-200 text-emerald-900'
                    }`}
                  >
                    {el}
                  </span>
                ))}
              </div>
            </div>

            <div
              className={`rounded-lg border p-3 ${
                dark ? 'bg-amber-950/20 border-amber-900/50' : 'bg-amber-50/60 border-amber-200/80'
              }`}
            >
              <div className={`text-[11px] font-bold mb-1.5 ${dark ? 'text-amber-300' : 'text-amber-800'}`}>
                RAM · Memoria Principal y Buses
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Registro de Direcciones (RD)', 'Selector de Memoria', 'Registro de Intercambio (RI)', 'Bus de Control', 'Bus de Direcciones', 'Bus de Datos'].map((el) => (
                  <span
                    key={el}
                    className={`text-[10.5px] font-mono px-2 py-0.5 rounded border ${
                      dark
                        ? 'bg-slate-900/80 border-amber-800/60 text-amber-200'
                        : 'bg-white border-amber-200 text-amber-900'
                    }`}
                  >
                    {el}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
