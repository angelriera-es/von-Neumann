import React from 'react';
import {
  MicroStep,
  PHASES,
  PhaseId,
  PhaseInfo,
  SIMULATOR_STEPS,
} from '../data/vonNeumannData';

interface CycleDiagramSvgProps {
  step: MicroStep;
  onSelectPhase: (phase: PhaseId) => void;
  dark: boolean;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

export const CycleDiagramSvg: React.FC<CycleDiagramSvgProps> = ({
  step,
  onSelectPhase,
  dark,
  svgRef,
}) => {
  const activePhase = step.phase;
  const surface = dark ? '#111827' : '#FFFFFF';
  const strokeBase = dark ? '#334155' : '#CBD5E1';
  const textPrimary = dark ? '#F8FAFC' : '#0F172A';
  const textSecondary = dark ? '#94A3B8' : '#475569';
  const edgeMuted = dark ? '#475569' : '#94A3B8';

  const getPhase = (id: PhaseId) => PHASES.find((p) => p.id === id)!;
  const getAccent = (p: PhaseInfo) => (dark ? p.accentDark : p.accentLight);
  const getSoftBg = (p: PhaseInfo) => (dark ? p.softBgDark : p.softBgLight);
  const getBorder = (p: PhaseInfo) => (dark ? p.borderDark : p.borderLight);

  const phaseCounts: Record<PhaseId, number> = {
    1: SIMULATOR_STEPS.filter((s) => s.phase === 1).length,
    2: SIMULATOR_STEPS.filter((s) => s.phase === 2).length,
    3: SIMULATOR_STEPS.filter((s) => s.phase === 3).length,
    4: SIMULATOR_STEPS.filter((s) => s.phase === 4).length,
    5: SIMULATOR_STEPS.filter((s) => s.phase === 5).length,
  };

  const phaseCoords: Record<
    PhaseId,
    { x: number; y: number; w: number; h: number; ucLine: string; aluRamLine: string }
  > = {
    1: {
      x: 34,
      y: 94,
      w: 282,
      h: 176,
      ucLine: 'UC: Reloj · Secuenciador · μÓrdenes · RCP · RI',
      aluRamLine: 'RAM: RD → Selector (Lectura) → RI(RAM) · Caché',
    },
    2: {
      x: 356,
      y: 94,
      w: 286,
      h: 176,
      ucLine: 'UC: RI → Decodificador · Secuenciador · μÓrdenes',
      aluRamLine: 'UAL: REN → Circ. Operacional / FPU → AC · RAM',
    },
    3: {
      x: 890,
      y: 94,
      w: 316,
      h: 176,
      ucLine: 'UC: Reloj · Secuenciador · RCP (+1) → RI(UC)',
      aluRamLine: 'RAM: RD → Selector (Lectura Dato) → RI · Caché',
    },
    4: {
      x: 706,
      y: 392,
      w: 352,
      h: 184,
      ucLine: 'UC: RI → Decodificador · Microprograma · μÓrdenes',
      aluRamLine: 'UAL: Caché · REN → CO / FPU → AC + Reg. Estado',
    },
    5: {
      x: 248,
      y: 392,
      w: 368,
      h: 184,
      ucLine: 'UC: Reloj · Secuenciador · RCP · RI · Decodificador',
      aluRamLine: 'UAL/RAM: AC → RI(RAM) → Selector (Escritura) / Reg.',
    },
  };

  const isEdge12 = activePhase === 1 || activePhase === 2;
  const isEdge2Dec = activePhase === 2 || activePhase === 3;
  const isEdgeDec3 = activePhase === 2 || activePhase === 3;
  const isEdge34 = activePhase === 3 || activePhase === 4;
  const isEdge45 = activePhase === 4 || activePhase === 5;
  const isEdge51 = activePhase === 5 || activePhase === 1;

  const renderPhaseCard = (phase: PhaseInfo) => {
    const { x, y, w, h, ucLine, aluRamLine } = phaseCoords[phase.id];
    const isActive = activePhase === phase.id;
    const accent = getAccent(phase);
    const softBg = getSoftBg(phase);
    const border = getBorder(phase);

    return (
      <g
        key={phase.id}
        onClick={() => onSelectPhase(phase.id)}
        className="cursor-pointer"
        role="button"
        tabIndex={0}
        aria-label={phase.title}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectPhase(phase.id);
          }
        }}
      >
        {isActive && (
          <rect
            x={x - 5}
            y={y - 5}
            width={w + 10}
            height={h + 10}
            rx={18}
            fill="none"
            stroke={accent}
            strokeWidth={2}
            opacity={0.45}
            className="animate-pulse-ring"
          />
        )}

        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={14}
          fill={isActive ? (dark ? '#172033' : '#FFFFFF') : surface}
          stroke={isActive ? accent : border}
          strokeWidth={isActive ? 2.5 : 1.5}
          filter={isActive ? 'url(#cShadowActive)' : 'url(#cShadow)'}
        />

        {/* Top color strip */}
        <path
          d={`M ${x + 14} ${y} H ${x + w - 14} A 14 14 0 0 1 ${x + w} ${y + 14} V ${y + 18} H ${x} V ${y + 14} A 14 14 0 0 1 ${x + 14} ${y} Z`}
          fill={accent}
          opacity={isActive ? 1 : 0.85}
        />

        {/* Number badge */}
        <circle
          cx={x + 26}
          cy={y + 42}
          r={14}
          fill={softBg}
          stroke={accent}
          strokeWidth={1.6}
        />
        <text
          x={x + 26}
          y={y + 47}
          textAnchor="middle"
          fill={accent}
          fontSize={13.5}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          {phase.id}
        </text>

        {/* Micro-steps count pill */}
        <rect
          x={x + w - 118}
          y={y + 30}
          width={104}
          height={22}
          rx={11}
          fill={softBg}
        />
        <text
          x={x + w - 66}
          y={y + 44.5}
          textAnchor="middle"
          fill={accent}
          fontSize={9.6}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          {phase.code} · {phaseCounts[phase.id]} pasos
        </text>

        {/* Title */}
        <text
          x={x + 16}
          y={y + 77}
          fill={textPrimary}
          fontSize={14}
          fontWeight={700}
        >
          {phase.title.replace(/^\d+\.\s*/, '')}
        </text>

        {/* Subtitle */}
        <text
          x={x + 16}
          y={y + 95}
          fill={textSecondary}
          fontSize={10.5}
        >
          {phase.id === 3
            ? '(Condicional: si la instrucción los necesita)'
            : phase.id === 5
            ? 'En registro o en memoria, según corresponda'
            : phase.subtitle.length > 46
            ? `${phase.subtitle.slice(0, 45)}…`
            : phase.subtitle}
        </text>

        {/* UC elements row */}
        <rect
          x={x + 12}
          y={y + 108}
          width={w - 24}
          height={24}
          rx={6}
          fill={dark ? 'rgba(37, 99, 235, 0.14)' : '#EFF6FF'}
          stroke={dark ? '#1E3A8A' : '#BFDBFE'}
          strokeWidth={0.9}
        />
        <text
          x={x + 20}
          y={y + 123.5}
          fill={dark ? '#93C5FD' : '#1D4ED8'}
          fontSize={9.3}
          fontWeight={600}
          fontFamily="JetBrains Mono, monospace"
        >
          {ucLine}
        </text>

        {/* UAL / RAM elements row */}
        <rect
          x={x + 12}
          y={y + 138}
          width={w - 24}
          height={24}
          rx={6}
          fill={dark ? 'rgba(5, 150, 105, 0.14)' : '#ECFDF5'}
          stroke={dark ? '#065F46' : '#A7F3D0'}
          strokeWidth={0.9}
        />
        <text
          x={x + 20}
          y={y + 153.5}
          fill={dark ? '#6EE7B7' : '#047857'}
          fontSize={9.3}
          fontWeight={600}
          fontFamily="JetBrains Mono, monospace"
        >
          {aluRamLine}
        </text>
      </g>
    );
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1240 730"
      className="w-full h-full max-h-[730px] select-none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Diagrama del ciclo de ejecución de von Neumann en 5 fases con componentes de UC, UAL y RAM"
    >
      <defs>
        <filter id="cShadow" x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow
            dx="0"
            dy="3"
            stdDeviation="5"
            floodColor={dark ? '#000000' : '#0F172A'}
            floodOpacity={dark ? '0.35' : '0.07'}
          />
        </filter>
        <filter id="cShadowActive" x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow
            dx="0"
            dy="6"
            stdDeviation="10"
            floodColor={dark ? '#000000' : '#0F172A'}
            floodOpacity={dark ? '0.55' : '0.13'}
          />
        </filter>
        {[
          { id: 'cArrowMuted', color: edgeMuted },
          { id: 'cArrowBlue', color: dark ? '#60A5FA' : '#2563EB' },
          { id: 'cArrowViolet', color: dark ? '#A78BFA' : '#7C3AED' },
          { id: 'cArrowAmber', color: dark ? '#FBBF24' : '#D97706' },
          { id: 'cArrowEmerald', color: dark ? '#34D399' : '#059669' },
          { id: 'cArrowRose', color: dark ? '#FB7185' : '#E11D48' },
        ].map((m) => (
          <marker
            key={m.id}
            id={m.id}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 8.5 5 L 0 8.8 z" fill={m.color} />
          </marker>
        ))}
      </defs>

      {/* Top Title & Element Legend Bar */}
      <g>
        <text
          x={34}
          y={40}
          fill={textPrimary}
          fontSize={16.5}
          fontWeight={700}
        >
          El ciclo de ejecución de von Neumann en 5 fases
        </text>
        <text
          x={34}
          y={60}
          fill={textSecondary}
          fontSize={11.5}
        >
          Incluye interacción completa de UC (Reloj, Secuenciador, Decodificador, Microprograma/Microórdenes, RI, RCP), UAL (FPU, Circuito Operacional, Reg. Estado, Reg. Entrada, Caché, Acumulador) y RAM
        </text>

        <rect
          x={966}
          y={20}
          width={240}
          height={44}
          rx={10}
          fill={surface}
          stroke={getAccent(getPhase(activePhase))}
          strokeWidth={1.4}
        />
        <text
          x={980}
          y={38}
          fill={textSecondary}
          fontSize={9.5}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          SIMULADOR ACTIVO · PASO {step.id}/40
        </text>
        <text
          x={980}
          y={54}
          fill={getAccent(getPhase(activePhase))}
          fontSize={11}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          Fase {activePhase}: {getPhase(activePhase).code} · RCP={step.state.rcp}
        </text>
      </g>

      {/* ================= FLOW CONNECTORS ================= */}
      {/* 1 -> 2 */}
      <path
        d="M 316 182 L 348 182"
        fill="none"
        stroke={isEdge12 ? getAccent(getPhase(1)) : edgeMuted}
        strokeWidth={isEdge12 ? 2.6 : 1.8}
        strokeDasharray={isEdge12 ? '8 6' : undefined}
        className={isEdge12 ? 'animate-flow-dash' : undefined}
        markerEnd={isEdge12 ? 'url(#cArrowBlue)' : 'url(#cArrowMuted)'}
      />

      {/* 2 -> Decision Diamond */}
      <path
        d="M 642 182 L 692 182"
        fill="none"
        stroke={isEdge2Dec ? getAccent(getPhase(2)) : edgeMuted}
        strokeWidth={isEdge2Dec ? 2.6 : 1.8}
        strokeDasharray={isEdge2Dec ? '8 6' : undefined}
        className={isEdge2Dec ? 'animate-flow-dash' : undefined}
        markerEnd={isEdge2Dec ? 'url(#cArrowViolet)' : 'url(#cArrowMuted)'}
      />

      {/* Decision -> 3 (Sí) */}
      <path
        d="M 832 182 L 882 182"
        fill="none"
        stroke={isEdgeDec3 ? getAccent(getPhase(3)) : edgeMuted}
        strokeWidth={isEdgeDec3 ? 2.6 : 1.8}
        strokeDasharray={isEdgeDec3 ? '8 6' : undefined}
        className={isEdgeDec3 ? 'animate-flow-dash' : undefined}
        markerEnd={isEdgeDec3 ? 'url(#cArrowAmber)' : 'url(#cArrowMuted)'}
      />
      <rect
        x={840}
        y={155}
        width={30}
        height={19}
        rx={6}
        fill={isEdgeDec3 ? getSoftBg(getPhase(3)) : surface}
        stroke={isEdgeDec3 ? getAccent(getPhase(3)) : strokeBase}
        strokeWidth={1}
      />
      <text x={855} y={168} textAnchor="middle" fill={isEdgeDec3 ? getAccent(getPhase(3)) : textSecondary} fontSize={10} fontWeight={700}>
        Sí
      </text>

      {/* 3 -> 4 */}
      <path
        d="M 1048 270 L 1048 318 Q 1048 332 1034 332 L 966 332 Q 952 332 952 346 L 952 384"
        fill="none"
        stroke={isEdge34 ? getAccent(getPhase(3)) : edgeMuted}
        strokeWidth={isEdge34 ? 2.6 : 1.8}
        strokeDasharray={isEdge34 ? '8 6' : undefined}
        className={isEdge34 ? 'animate-flow-dash' : undefined}
        markerEnd={isEdge34 ? 'url(#cArrowAmber)' : 'url(#cArrowMuted)'}
      />
      <rect
        x={972}
        y={292}
        width={150}
        height={22}
        rx={7}
        fill={isEdge34 ? getSoftBg(getPhase(3)) : surface}
        stroke={isEdge34 ? getAccent(getPhase(3)) : strokeBase}
        strokeWidth={1}
      />
      <text x={1047} y={306.5} textAnchor="middle" fill={isEdge34 ? getAccent(getPhase(3)) : textSecondary} fontSize={9.6} fontWeight={600}>
        Dato listo (RI → REN)
      </text>

      {/* Repeat loop 4 -> 3 for second operand */}
      <path
        d="M 1058 484 L 1166 484 Q 1180 484 1180 470 L 1180 278"
        fill="none"
        stroke={activePhase === 4 ? getAccent(getPhase(4)) : edgeMuted}
        strokeWidth={1.6}
        strokeDasharray="5 4"
        markerEnd={activePhase === 4 ? 'url(#cArrowEmerald)' : 'url(#cArrowMuted)'}
      />
      <rect
        x={1084}
        y={356}
        width={126}
        height={32}
        rx={8}
        fill={surface}
        stroke={strokeBase}
        strokeWidth={1}
      />
      <text x={1147} y={370} textAnchor="middle" fill={textPrimary} fontSize={9.2} fontWeight={700}>
        ¿2.º Dato / Operando?
      </text>
      <text x={1147} y={382} textAnchor="middle" fill={textSecondary} fontSize={8.8}>
        Repite fases 3 → 4
      </text>

      {/* Decision -> 4 (No · Bypass) */}
      <path
        d="M 766 238 L 766 384"
        fill="none"
        stroke={edgeMuted}
        strokeWidth={1.8}
        strokeDasharray="6 5"
        markerEnd="url(#cArrowMuted)"
      />
      <rect
        x={702}
        y={302}
        width={128}
        height={24}
        rx={7}
        fill={surface}
        stroke={strokeBase}
        strokeWidth={1.1}
      />
      <text x={766} y={317.5} textAnchor="middle" fill={textSecondary} fontSize={9.8} fontWeight={700}>
        No · Omite Fase 3
      </text>

      {/* 4 -> 5 */}
      <path
        d="M 706 484 L 624 484"
        fill="none"
        stroke={isEdge45 ? getAccent(getPhase(4)) : edgeMuted}
        strokeWidth={isEdge45 ? 2.6 : 1.8}
        strokeDasharray={isEdge45 ? '8 6' : undefined}
        className={isEdge45 ? 'animate-flow-dash' : undefined}
        markerEnd={isEdge45 ? 'url(#cArrowEmerald)' : 'url(#cArrowMuted)'}
      />
      <rect
        x={628}
        y={455}
        width={68}
        height={20}
        rx={6}
        fill={isEdge45 ? getSoftBg(getPhase(4)) : surface}
        stroke={isEdge45 ? getAccent(getPhase(4)) : strokeBase}
        strokeWidth={1}
      />
      <text x={662} y={468.5} textAnchor="middle" fill={isEdge45 ? getAccent(getPhase(4)) : textSecondary} fontSize={9.4} fontWeight={600}>
        AC / Flags
      </text>

      {/* 5 -> 1 Cyclic Loopback */}
      <path
        d="M 248 484 L 146 484 Q 130 484 130 468 L 130 278"
        fill="none"
        stroke={isEdge51 ? getAccent(getPhase(5)) : edgeMuted}
        strokeWidth={isEdge51 ? 2.6 : 1.8}
        strokeDasharray={isEdge51 ? '8 6' : undefined}
        className={isEdge51 ? 'animate-flow-dash' : undefined}
        markerEnd={isEdge51 ? 'url(#cArrowRose)' : 'url(#cArrowMuted)'}
      />
      <rect
        x={44}
        y={356}
        width={172}
        height={34}
        rx={9}
        fill={isEdge51 ? getSoftBg(getPhase(5)) : surface}
        stroke={isEdge51 ? getAccent(getPhase(5)) : strokeBase}
        strokeWidth={1.2}
      />
      <text x={130} y={371} textAnchor="middle" fill={isEdge51 ? getAccent(getPhase(5)) : textPrimary} fontSize={10} fontWeight={700}>
        Siguiente ciclo (RCP + 1)
      </text>
      <text x={130} y={384} textAnchor="middle" fill={textSecondary} fontSize={9} fontFamily="JetBrains Mono, monospace">
        o Finalización (FIN / HALT)
      </text>

      {/* ================= DECISION DIAMOND ================= */}
      <g onClick={() => onSelectPhase(3)} className="cursor-pointer">
        <polygon
          points="766,126 832,182 766,238 700,182"
          fill={activePhase === 2 || activePhase === 3 ? (dark ? '#1E1B4B' : '#FFFBEB') : surface}
          stroke={activePhase === 3 ? getAccent(getPhase(3)) : activePhase === 2 ? getAccent(getPhase(2)) : strokeBase}
          strokeWidth={activePhase === 2 || activePhase === 3 ? 2.2 : 1.5}
          filter="url(#cShadow)"
        />
        <text x={766} y={176} textAnchor="middle" fill={textPrimary} fontSize={10.8} fontWeight={700}>
          ¿Necesita
        </text>
        <text x={766} y={191} textAnchor="middle" fill={textPrimary} fontSize={10.8} fontWeight={700}>
          datos?
        </text>
      </g>

      {/* ================= CENTER HARDWARE SUMMARY BOX ================= */}
      <g>
        <rect
          x={256}
          y={294}
          width={418}
          height={74}
          rx={12}
          fill={dark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.94)'}
          stroke={strokeBase}
          strokeDasharray="4 3"
          strokeWidth={1.2}
        />
        <text x={465} y={314} textAnchor="middle" fill={textPrimary} fontSize={11} fontWeight={700}>
          Componentes transversales sincronizados por el Reloj (CLK)
        </text>
        <text x={465} y={331} textAnchor="middle" fill={dark ? '#93C5FD' : '#1D4ED8'} fontSize={9.6} fontFamily="JetBrains Mono, monospace">
          UC: Reloj · Secuenciador · Microprograma/Microórdenes · Decodificador · RI · RCP
        </text>
        <text x={465} y={346} textAnchor="middle" fill={dark ? '#6EE7B7' : '#047857'} fontSize={9.6} fontFamily="JetBrains Mono, monospace">
          UAL: FPU · Circuito Operacional · Reg. Estado · Reg. Entrada · Caché · Acumulador
        </text>
        <text x={465} y={361} textAnchor="middle" fill={dark ? '#FBBF24' : '#B45309'} fontSize={9.6} fontFamily="JetBrains Mono, monospace">
          RAM & Buses: RD · Selector de Memoria · RI(RAM) · Bus Control / Dir / Datos
        </text>
      </g>

      {/* ================= PHASE 5 DUAL DESTINATION SPLIT ================= */}
      <g onClick={() => onSelectPhase(5)} className="cursor-pointer">
        <path
          d="M 362 576 L 362 598 Q 362 604 354 604 L 336 604 Q 328 604 328 612 L 328 622"
          fill="none"
          stroke={activePhase === 5 ? getAccent(getPhase(5)) : edgeMuted}
          strokeWidth={activePhase === 5 ? 2.2 : 1.5}
        />
        <path
          d="M 502 576 L 502 598 Q 502 604 510 604 L 528 604 Q 536 604 536 612 L 536 622"
          fill="none"
          stroke={activePhase === 5 ? getAccent(getPhase(5)) : edgeMuted}
          strokeWidth={activePhase === 5 ? 2.2 : 1.5}
        />

        {/* Destino 1: Registro / Acumulador */}
        <rect
          x={226}
          y={624}
          width={200}
          height={64}
          rx={10}
          fill={surface}
          stroke={activePhase === 5 ? getBorder(getPhase(5)) : strokeBase}
          strokeWidth={1.4}
        />
        <text x={242} y={646} fill={textPrimary} fontSize={11.5} fontWeight={700}>
          En un Registro (CPU / UAL)
        </text>
        <text x={242} y={663} fill={textSecondary} fontSize={9.8}>
          Acumulador / Caché / Reg. Estado
        </text>
        <text x={242} y={678} fill={getAccent(getPhase(5))} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
          AC = {step.state.ac}
        </text>

        {/* Destino 2: Memoria RAM */}
        <rect
          x={444}
          y={624}
          width={216}
          height={64}
          rx={10}
          fill={activePhase === 5 ? getSoftBg(getPhase(5)) : surface}
          stroke={activePhase === 5 ? getAccent(getPhase(5)) : strokeBase}
          strokeWidth={activePhase === 5 ? 2 : 1.4}
        />
        <text x={460} y={646} fill={textPrimary} fontSize={11.5} fontWeight={700}>
          En Memoria Principal (RAM)
        </text>
        <text x={460} y={663} fill={textSecondary} fontSize={9.8}>
          AC → RI(RAM) → Selector (Escritura)
        </text>
        <text x={460} y={678} fill={getAccent(getPhase(5))} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
          RAM[0x0012] = {step.state.ramResult}
        </text>
      </g>

      {/* ================= 5 PHASE CARDS ================= */}
      {PHASES.map(renderPhaseCard)}
    </svg>
  );
};
