import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Workflow,
} from 'lucide-react';
import {
  ComponentId,
  PHASES,
  PhaseId,
  SIMULATOR_STEPS,
} from './data/vonNeumannData';
import { CycleDiagramSvg } from './components/CycleDiagramSvg';
import { DatapathDiagramSvg } from './components/DatapathDiagramSvg';
import { PhaseInspector } from './components/PhaseInspector';
import { DefinitionsSection } from './components/DefinitionsSection';
import { exportSvgElement } from './utils/exportSvg';

type ViewMode = 'architecture' | 'cycle' | 'definitions';

export function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('architecture');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [dark, setDark] = useState<boolean>(false);
  const [selectedComponent, setSelectedComponent] = useState<ComponentId | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const currentStep = SIMULATOR_STEPS[stepIndex] ?? SIMULATOR_STEPS[0];
  const currentPhaseInfo = PHASES.find((p) => p.id === currentStep.phase)!;
  const currentPhaseSteps = SIMULATOR_STEPS.filter((s) => s.phase === currentStep.phase);
  const internalStepPosition = currentPhaseSteps.findIndex((s) => s.id === currentStep.id) + 1;

  const goToNextStep = useCallback(() => {
    setStepIndex((prev) => (prev + 1) % SIMULATOR_STEPS.length);
    setSelectedComponent(null);
  }, []);

  const goToPrevStep = useCallback(() => {
    setStepIndex((prev) => (prev - 1 + SIMULATOR_STEPS.length) % SIMULATOR_STEPS.length);
    setSelectedComponent(null);
  }, []);

  const handleSelectPhase = useCallback((phase: PhaseId) => {
    setIsPlaying(false);
    const firstIdx = SIMULATOR_STEPS.findIndex((s) => s.phase === phase);
    if (firstIdx !== -1) {
      setStepIndex(firstIdx);
      setSelectedComponent(null);
    }
  }, []);

  const handleSelectStepId = useCallback((stepId: number) => {
    setIsPlaying(false);
    const idx = SIMULATOR_STEPS.findIndex((s) => s.id === stepId);
    if (idx !== -1) {
      setStepIndex(idx);
      setSelectedComponent(null);
    }
  }, []);

  const handleOpenComponentFromDefinitions = useCallback((id: ComponentId) => {
    setIsPlaying(false);
    setSelectedComponent(id);
    setViewMode('architecture');
  }, []);

  const handleOpenDefinitions = useCallback(() => {
    setIsPlaying(false);
    setViewMode('definitions');
  }, []);

  const handleOpenPhaseFromDefinitions = useCallback(
    (phase: PhaseId) => {
      handleSelectPhase(phase);
      setViewMode('cycle');
    },
    [handleSelectPhase]
  );

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= SIMULATOR_STEPS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1900);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsPlaying(false);
        setViewMode((current) => current === 'definitions' ? 'architecture' : 'definitions');
        return;
      }
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (viewMode === 'definitions') return;
      if (e.key === ' ' && target?.closest('button, summary, [role="button"]')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        goToNextStep();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        goToPrevStep();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (['1', '2', '3', '4', '5'].includes(e.key)) {
        handleSelectPhase(Number(e.key) as PhaseId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, goToNextStep, goToPrevStep, handleSelectPhase]);

  const handleExportSvg = () => {
    const filename =
      viewMode === 'architecture'
        ? `arquitectura-von-neumann-paso-${currentStep.id}.svg`
        : `ciclo-von-neumann-5-fases-fase-${currentStep.phase}.svg`;
    exportSvgElement(svgRef.current, filename, dark);
  };

  return (
    <div
      className={`min-h-screen lg:h-screen flex flex-col overflow-x-hidden lg:overflow-hidden transition-colors duration-200 ${
        dark ? 'bg-[#0B1120] text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* ================= TOP STUDIO HEADER ================= */}
      <header
        className={`min-h-14 lg:h-14 py-2 lg:py-0 shrink-0 px-3 sm:px-4 lg:px-5 border-b flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-3 z-20 ${
          dark
            ? 'bg-[#0F172A]/95 border-slate-800'
            : 'bg-white/95 border-slate-200'
        } backdrop-blur-sm`}
      >
        {/* Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              dark
                ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                : 'bg-blue-600 text-white shadow-xs'
            }`}
          >
            <Cpu className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight truncate">
                Arquitectura y Ciclo de von Neumann
              </h1>
              <span
                className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-mono font-semibold ${
                  dark
                    ? 'bg-slate-800 text-slate-300 border border-slate-700'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                5 Fases · 40 Pasos
              </span>
            </div>
          </div>
        </div>

        {/* Center View Mode Switcher */}
        <div
          className={`order-3 w-full sm:order-none sm:w-auto justify-center flex items-center p-1 rounded-lg border ${
            dark
              ? 'bg-slate-900 border-slate-800'
              : 'bg-slate-100/90 border-slate-200/80'
          }`}
        >
          <button
            onClick={() => setViewMode('architecture')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'architecture'
                ? dark
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'bg-white text-slate-900 shadow-xs'
                : dark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Diagrama Completo (UC · UAL · RAM)</span>
            <span className="sm:hidden">UC·UAL·RAM</span>
          </button>
          <button
            onClick={() => setViewMode('cycle')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'cycle'
                ? dark
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'bg-white text-slate-900 shadow-xs'
                : dark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Workflow className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Ciclo en 5 Fases</span>
            <span className="md:hidden">5 Fases</span>
          </button>
          <button
            onClick={() => {
              setIsPlaying(false);
              setViewMode('definitions');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'definitions'
                ? dark
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'bg-white text-slate-900 shadow-xs'
                : dark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Glosario</span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {viewMode !== 'definitions' && (
            <button
              onClick={handleExportSvg}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                dark
                  ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Descargar diagrama actual en formato SVG"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Exportar SVG</span>
            </button>
          )}

          <button
            onClick={() => setDark((d) => !d)}
            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer ${
              dark
                ? 'bg-slate-900 border-slate-700 text-amber-300 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            aria-label={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            title={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ================= MAIN WORKSPACE ================= */}
      {viewMode === 'definitions' ? (
        <main
          className={`flex-1 min-w-0 overflow-y-auto ${
            dark ? 'diagram-grid-dark' : 'diagram-grid-light'
          }`}
        >
          <DefinitionsSection
            dark={dark}
            onOpenComponent={handleOpenComponentFromDefinitions}
            onOpenPhase={handleOpenPhaseFromDefinitions}
          />
        </main>
      ) : (
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden min-w-0">
        {/* Interactive Canvas Column */}
        <main
          className={`flex-1 flex flex-col min-w-0 min-h-[560px] lg:min-h-0 relative ${
            dark ? 'diagram-grid-dark' : 'diagram-grid-light'
          }`}
        >
          {/* Progress Bar & Active Phase Strip */}
          <div
            className={`px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 z-10 ${
              dark
                ? 'bg-[#0B1120]/85 border-slate-800/80'
                : 'bg-white/85 border-slate-200/80'
            } backdrop-blur-xs`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-bold text-white shrink-0"
                style={{ backgroundColor: currentPhaseInfo.accentLight }}
              >
                FASE {currentStep.phase}
              </span>
              <span className="text-xs font-semibold truncate">
                {currentPhaseInfo.tableTitle}
              </span>
              {currentStep.subSection && (
                <span
                  className={`hidden xl:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                    dark
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {currentStep.subSection}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="hidden sm:flex items-center gap-2">
                <div
                  className={`w-24 h-1.5 rounded-full overflow-hidden ${
                    dark ? 'bg-slate-800' : 'bg-slate-200'
                  }`}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${(currentStep.id / SIMULATOR_STEPS.length) * 100}%`,
                      backgroundColor: currentPhaseInfo.accentLight,
                    }}
                  />
                </div>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    dark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                  title={`Paso interno ${internalStepPosition} de ${currentPhaseSteps.length} en la Fase ${currentStep.phase}`}
                >
                  Interno {internalStepPosition}/{currentPhaseSteps.length} · {currentStep.id}/{SIMULATOR_STEPS.length}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    goToPrevStep();
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                    dark
                      ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                  title="Paso interno anterior (←)"
                  aria-label="Paso interno anterior"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Anterior</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    goToNextStep();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
                  style={{ backgroundColor: currentPhaseInfo.accentLight }}
                  title="Siguiente paso interno (→)"
                  aria-label="Siguiente paso interno"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Centered SVG Stage */}
          <div className="flex-1 flex items-center justify-center p-2.5 sm:p-4 pb-20 lg:pb-20 overflow-auto">
            <div className="w-full max-w-[1240px] mx-auto">
              {viewMode === 'architecture' ? (
                <DatapathDiagramSvg
                  svgRef={svgRef}
                  step={currentStep}
                  dark={dark}
                  selectedComponent={selectedComponent}
                  onSelectComponent={setSelectedComponent}
                />
              ) : (
                <CycleDiagramSvg
                  svgRef={svgRef}
                  step={currentStep}
                  onSelectPhase={handleSelectPhase}
                  dark={dark}
                />
              )}
            </div>
          </div>

          {/* Floating Bottom Playback & Micro-Step Dock */}
          <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-1.5rem)] max-w-fit">
            <div
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 rounded-2xl border shadow-lg backdrop-blur-md ${
                dark
                  ? 'bg-slate-900/92 border-slate-700/80 shadow-black/40'
                  : 'bg-white/95 border-slate-200/90 shadow-slate-900/10'
              }`}
            >
              <button
                onClick={() => {
                  setIsPlaying(false);
                  goToPrevStep();
                }}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  dark
                    ? 'hover:bg-slate-800 text-slate-300'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
                title="Micro-paso anterior (←)"
                aria-label="Micro-paso anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  if (stepIndex >= SIMULATOR_STEPS.length - 1) {
                    setStepIndex(0);
                  }
                  setIsPlaying((p) => !p);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isPlaying
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
                title="Simular paso a paso automáticamente (Espacio)"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Simular</span>
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  goToNextStep();
                }}
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  dark
                    ? 'bg-slate-800/80 border-slate-700 hover:bg-slate-800 text-slate-100'
                    : 'bg-slate-100 border-slate-200 hover:bg-slate-200/80 text-slate-800'
                }`}
                title={`Siguiente paso interno (${internalStepPosition}/${currentPhaseSteps.length} en Fase ${currentStep.phase}) · (→)`}
                aria-label="Siguiente paso interno"
              >
                <span className="hidden sm:inline">Sig. paso</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <div
                className={`h-5 w-px mx-0.5 ${
                  dark ? 'bg-slate-700' : 'bg-slate-200'
                }`}
              />

              {/* Quick Phase Jump Buttons 1-5 */}
              <div className="flex items-center gap-1">
                {PHASES.map((p) => {
                  const isCurrent = p.id === currentStep.phase;
                  const pAccent = dark ? p.accentDark : p.accentLight;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleSelectPhase(p.id)}
                      className={`h-7 px-2 sm:px-2.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1 ${
                        isCurrent
                          ? 'text-white shadow-xs'
                          : dark
                          ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                      style={{
                        backgroundColor: isCurrent ? p.accentLight : undefined,
                      }}
                      title={`Ir a ${p.title}`}
                    >
                      <span>{p.id}</span>
                      <span
                        className="hidden md:inline text-[10.5px] font-sans font-semibold"
                        style={{ color: isCurrent ? '#FFFFFF' : pAccent }}
                      >
                        {p.code}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setStepIndex(0);
                  setSelectedComponent(null);
                }}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  dark
                    ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'
                    : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'
                }`}
                title="Reiniciar al Paso 1"
                aria-label="Reiniciar al Paso 1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </main>

        {/* Right-Hand Simulator Table & Hardware Inspector */}
        <PhaseInspector
          step={currentStep}
          onSelectStep={handleSelectStepId}
          onSelectPhase={handleSelectPhase}
          onNextStep={() => {
            setIsPlaying(false);
            goToNextStep();
          }}
          onPrevStep={() => {
            setIsPlaying(false);
            goToPrevStep();
          }}
          onSelectComponent={setSelectedComponent}
          onOpenDefinitions={handleOpenDefinitions}
          selectedComponent={selectedComponent}
          dark={dark}
        />
      </div>
      )}
    </div>
  );
}

export default App;
