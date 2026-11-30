import React from 'react';
import {
  ComponentId,
  HARDWARE_COMPONENTS,
  MicroStep,
  PHASES,
} from '../data/vonNeumannData';

interface DatapathDiagramSvgProps {
  step: MicroStep;
  dark: boolean;
  selectedComponent: ComponentId | null;
  onSelectComponent: (id: ComponentId) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

interface BoxCoords {
  x: number;
  y: number;
  w: number;
  h: number;
}

const COMPONENT_BOXES: Partial<Record<ComponentId, BoxCoords>> = {
  // UC
  'uc-clock': { x: 58, y: 146, w: 144, h: 68 },
  'uc-sequencer': { x: 218, y: 146, w: 204, h: 68 },
  'uc-microprogram': { x: 438, y: 146, w: 242, h: 68 },
  'uc-pc': { x: 58, y: 242, w: 196, h: 128 },
  'uc-ir': { x: 270, y: 242, w: 200, h: 128 },
  'uc-decoder': { x: 486, y: 242, w: 194, h: 128 },
  // UAL
  'alu-cache': { x: 58, y: 444, w: 196, h: 102 },
  'alu-input': { x: 270, y: 444, w: 200, h: 102 },
  'alu-opcircuit': { x: 486, y: 444, w: 194, h: 102 },
  'alu-fpu': { x: 58, y: 566, w: 196, h: 102 },
  'alu-status': { x: 270, y: 566, w: 200, h: 102 },
  'alu-acc': { x: 486, y: 566, w: 194, h: 102 },
  // RAM
  'ram-rd': { x: 874, y: 124, w: 322, h: 86 },
  'ram-selector': { x: 874, y: 238, w: 322, h: 88 },
  'ram-cells': { x: 874, y: 348, w: 322, h: 218 },
  'ram-ri': { x: 874, y: 588, w: 322, h: 94 },
};

function getTransferPath(origin: ComponentId, dest: ComponentId): { d: string; labelX: number; labelY: number } | null {
  const key = `${origin}->${dest}`;
  switch (key) {
    case 'uc-pc->ram-rd':
      return {
        d: 'M 156 370 L 156 392 L 732 392 L 732 167 L 866 167',
        labelX: 784,
        labelY: 155,
      };
    case 'uc-pc->uc-pc':
      return {
        d: 'M 220 242 C 220 218, 92 218, 92 242',
        labelX: 156,
        labelY: 222,
      };
    case 'uc-ir->uc-decoder':
      return {
        d: 'M 470 306 L 478 306',
        labelX: 478,
        labelY: 294,
      };
    case 'uc-ir->ram-rd':
      return {
        d: 'M 370 370 L 370 392 L 732 392 L 732 167 L 866 167',
        labelX: 784,
        labelY: 155,
      };
    case 'ram-rd->ram-selector':
      return {
        d: 'M 1035 210 L 1035 230',
        labelX: 1096,
        labelY: 226,
      };
    case 'ram-selector->ram-ri':
      return {
        d: 'M 1196 282 L 1212 282 L 1212 635 L 1204 635',
        labelX: 1170,
        labelY: 576,
      };
    case 'ram-ri->ram-selector':
      return {
        d: 'M 1196 635 L 1212 635 L 1212 282 L 1204 282',
        labelX: 1168,
        labelY: 576,
      };
    case 'ram-ri->uc-ir':
      return {
        d: 'M 874 635 L 764 635 L 764 388 L 370 388 L 370 378',
        labelX: 784,
        labelY: 514,
      };
    case 'ram-ri->alu-input':
      return {
        d: 'M 874 635 L 764 635 L 764 418 L 370 418 L 370 436',
        labelX: 784,
        labelY: 514,
      };
    case 'alu-input->alu-opcircuit':
      return {
        d: 'M 470 495 L 478 495',
        labelX: 478,
        labelY: 484,
      };
    case 'alu-opcircuit->alu-acc':
      return {
        d: 'M 583 546 L 583 558',
        labelX: 618,
        labelY: 558,
      };
    case 'alu-acc->ram-ri':
      return {
        d: 'M 680 617 L 764 617 L 764 635 L 866 635',
        labelX: 784,
        labelY: 604,
      };
    default:
      return null;
  }
}

export const DatapathDiagramSvg: React.FC<DatapathDiagramSvgProps> = ({
  step,
  dark,
  selectedComponent,
  onSelectComponent,
  svgRef,
}) => {
  const phase = PHASES.find((p) => p.id === step.phase)!;
  const accent = dark ? phase.accentDark : phase.accentLight;
  const softBg = dark ? phase.softBgDark : phase.softBgLight;

  const surface = dark ? '#111827' : '#FFFFFF';
  const surfaceSub = dark ? '#0F172A' : '#F8FAFC';
  const strokeBase = dark ? '#334155' : '#CBD5E1';
  const textPrimary = dark ? '#F8FAFC' : '#0F172A';
  const textSecondary = dark ? '#94A3B8' : '#475569';
  const mutedWire = dark ? '#334155' : '#94A3B8';

  const activeSet = new Set<ComponentId>(step.activeComponents);
  const changedSet = new Set<string>(step.state.changed);

  const isOrigin = (id: ComponentId) => step.originId === id;
  const isDest = (id: ComponentId) => step.destId === id;
  const isActive = (id: ComponentId) => activeSet.has(id) || selectedComponent === id;

  const originColor = dark ? '#38BDF8' : '#0284C7';
  const destColor = dark ? '#34D399' : '#059669';

  const getBoxVisuals = (id: ComponentId) => {
    const origin = isOrigin(id);
    const dest = isDest(id);
    const active = isActive(id);
    const selected = selectedComponent === id;

    let stroke = strokeBase;
    let strokeWidth = 1.3;
    let fill = surface;

    if (origin && dest) {
      stroke = accent;
      strokeWidth = 2.6;
      fill = dark ? '#172033' : '#FFFFFF';
    } else if (dest) {
      stroke = destColor;
      strokeWidth = 2.6;
      fill = dark ? '#0F2922' : '#ECFDF5';
    } else if (origin) {
      stroke = originColor;
      strokeWidth = 2.6;
      fill = dark ? '#0C2438' : '#F0F9FF';
    } else if (active) {
      stroke = accent;
      strokeWidth = 1.9;
      fill = dark ? '#162032' : '#FFFFFF';
    }

    if (selected) {
      stroke = accent;
      strokeWidth = Math.max(strokeWidth, 2.8);
      if (!origin && !dest) fill = dark ? '#172033' : '#FFFFFF';
    }

    return { fill, stroke, strokeWidth, origin, dest, active };
  };

  const renderRoleBadge = (id: ComponentId, box: BoxCoords) => {
    const origin = isOrigin(id);
    const dest = isDest(id);
    if (!origin && !dest) return null;

    const label = origin && dest ? 'ORIGEN / +1' : origin ? 'ORIGEN' : 'DESTINO';
    const badgeColor = origin && dest ? accent : origin ? originColor : destColor;
    const width = origin && dest ? 74 : 56;

    return (
      <g>
        <rect
          x={box.x + box.w - width - 6}
          y={box.y - 10}
          width={width}
          height={18}
          rx={9}
          fill={badgeColor}
        />
        <text
          x={box.x + box.w - width / 2 - 6}
          y={box.y + 2.5}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize={8.8}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          {label}
        </text>
      </g>
    );
  };

  const transfer = getTransferPath(step.originId, step.destId);

  // Determine highlighted RAM cell address
  const highlightedRamAddr =
    step.state.rd === '0x0001' ||
    step.state.rd === '0x0002' ||
    step.state.rd === '0x0003' ||
    step.state.rd === '0x0004' ||
    step.state.rd === '0x0010' ||
    step.state.rd === '0x0011' ||
    step.state.rd === '0x0012'
      ? step.state.rd
      : null;

  const ramCells = [
    { addr: '0x0001', label: 'COD: SUMA [0x10]', tag: 'INST' },
    { addr: '0x0002', label: 'DATO1 [0x11]', tag: 'INST' },
    { addr: '0x0003', label: 'RES [0x12]', tag: 'INST' },
    { addr: '0x0004', label: 'FIN (HALT)', tag: 'INST' },
    { addr: '0x0010', label: '0x0005 (Valor 5)', tag: 'DATO' },
    { addr: '0x0011', label: '0x000A (Dato 1 = 10)', tag: 'DATO' },
    { addr: '0x0012', label: step.state.ramResult, tag: 'RES' },
  ];

  const renderSimpleCard = (
    id: ComponentId,
    title: string,
    subtitle: string,
    valueText: string,
    valueHighlight?: boolean
  ) => {
    const box = COMPONENT_BOXES[id]!;
    const vis = getBoxVisuals(id);
    const meta = HARDWARE_COMPONENTS[id];

    return (
      <g
        key={id}
        onClick={() => onSelectComponent(id)}
        className="cursor-pointer"
        role="button"
        aria-label={meta.fullName}
      >
        {(vis.origin || vis.dest) && (
          <rect
            x={box.x - 3}
            y={box.y - 3}
            width={box.w + 6}
            height={box.h + 6}
            rx={13}
            fill="none"
            stroke={vis.dest ? destColor : originColor}
            strokeWidth={1.8}
            opacity={0.45}
            className="animate-pulse-ring"
          />
        )}
        <rect
          x={box.x}
          y={box.y}
          width={box.w}
          height={box.h}
          rx={10}
          fill={vis.fill}
          stroke={vis.stroke}
          strokeWidth={vis.strokeWidth}
          filter={vis.origin || vis.dest ? 'url(#vnShadowActive)' : 'url(#vnShadow)'}
        />
        <text
          x={box.x + 12}
          y={box.y + 22}
          fill={vis.dest ? destColor : vis.origin ? originColor : vis.active ? accent : textPrimary}
          fontSize={11.5}
          fontWeight={700}
        >
          {title}
        </text>
        <text
          x={box.x + 12}
          y={box.y + 37}
          fill={textSecondary}
          fontSize={9.6}
        >
          {subtitle}
        </text>

        {/* Value strip */}
        <rect
          x={box.x + 10}
          y={box.y + box.h - 32}
          width={box.w - 20}
          height={23}
          rx={6}
          fill={dark ? '#090E1A' : '#F1F5F9'}
          stroke={valueHighlight ? accent : 'transparent'}
          strokeWidth={1}
        />
        <text
          x={box.x + 18}
          y={box.y + box.h - 17}
          fill={valueHighlight ? accent : textPrimary}
          fontSize={10.5}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          {valueText.length > 23 ? `${valueText.slice(0, 22)}…` : valueText}
        </text>

        {renderRoleBadge(id, box)}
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
      aria-label="Diagrama completo de arquitectura von Neumann: UC, UAL y RAM con simulación paso a paso"
    >
      <defs>
        <filter id="vnShadow" x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow
            dx="0"
            dy="2"
            stdDeviation="4"
            floodColor={dark ? '#000000' : '#0F172A'}
            floodOpacity={dark ? '0.32' : '0.06'}
          />
        </filter>
        <filter id="vnShadowActive" x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow
            dx="0"
            dy="4"
            stdDeviation="8"
            floodColor={dark ? '#000000' : '#0F172A'}
            floodOpacity={dark ? '0.52' : '0.13'}
          />
        </filter>

        <marker
          id="vnArrowAccent"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill={accent} />
        </marker>
        <marker
          id="vnArrowDest"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill={destColor} />
        </marker>
        <marker
          id="vnArrowMuted"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.4 L 8.5 5 L 0 8.6 z" fill={mutedWire} />
        </marker>
      </defs>

      {/* ==================== TOP BANNER: ACTIVE STEP & ORIGEN -> DESTINO ==================== */}
      <g>
        <rect
          x={24}
          y={14}
          width={1192}
          height={52}
          rx={12}
          fill={surface}
          stroke={accent}
          strokeWidth={1.5}
          filter="url(#vnShadow)"
        />
        <rect
          x={34}
          y={24}
          width={88}
          height={32}
          rx={8}
          fill={softBg}
          stroke={accent}
          strokeWidth={1}
        />
        <text
          x={78}
          y={38}
          textAnchor="middle"
          fill={accent}
          fontSize={9.5}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          FASE {step.phase} ({phase.code})
        </text>
        <text
          x={78}
          y={50}
          textAnchor="middle"
          fill={textPrimary}
          fontSize={9.8}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          PASO {step.id}/40
        </text>

        <text
          x={136}
          y={36}
          fill={originColor}
          fontSize={11}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          ORIGEN: {HARDWARE_COMPONENTS[step.originId].fullName}
        </text>
        <text
          x={526}
          y={36}
          fill={textSecondary}
          fontSize={12}
          fontWeight={700}
        >
          ━━▶
        </text>
        <text
          x={566}
          y={36}
          fill={destColor}
          fontSize={11}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          DESTINO: {HARDWARE_COMPONENTS[step.destId].fullName}
        </text>

        <text
          x={136}
          y={55}
          fill={textSecondary}
          fontSize={11}
        >
          {step.explanation.length > 125
            ? `${step.explanation.slice(0, 124)}…`
            : step.explanation}
        </text>

        {/* Micro-order pill on right */}
        <rect
          x={934}
          y={22}
          width={272}
          height={36}
          rx={8}
          fill={dark ? '#0B1120' : '#F8FAFC'}
          stroke={strokeBase}
          strokeWidth={1}
        />
        <text
          x={946}
          y={36}
          fill={textSecondary}
          fontSize={8.8}
          fontWeight={700}
          letterSpacing="0.04em"
        >
          MICROORDEN ACTIVA (UC)
        </text>
        <text
          x={946}
          y={51}
          fill={accent}
          fontSize={9.8}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          {step.microOrder.length > 37
            ? `${step.microOrder.slice(0, 36)}…`
            : step.microOrder}
        </text>
      </g>

      {/* ==================== CPU OUTER CONTAINER ==================== */}
      <rect
        x={24}
        y={78}
        width={684}
        height={628}
        rx={16}
        fill={dark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.84)'}
        stroke={strokeBase}
        strokeWidth={1.6}
        filter="url(#vnShadow)"
      />
      <rect
        x={42}
        y={88}
        width={256}
        height={20}
        rx={6}
        fill={dark ? '#1E293B' : '#F1F5F9'}
      />
      <text
        x={52}
        y={101.5}
        fill={textPrimary}
        fontSize={10.2}
        fontWeight={700}
        letterSpacing="0.04em"
      >
        CPU · UNIDAD CENTRAL DE PROCESAMIENTO
      </text>

      {/* ==================== UC SUB-CONTAINER ==================== */}
      <rect
        x={42}
        y={114}
        width={652}
        height={274}
        rx={13}
        fill={dark ? 'rgba(30, 41, 59, 0.35)' : 'rgba(239, 246, 255, 0.55)'}
        stroke={dark ? '#334155' : '#BFDBFE'}
        strokeWidth={1.4}
      />
      <text
        x={58}
        y={134}
        fill={dark ? '#93C5FD' : '#1D4ED8'}
        fontSize={11}
        fontWeight={700}
        letterSpacing="0.04em"
      >
        UC · UNIDAD DE CONTROL (Reloj · Secuenciador · Microprograma · Decodificador · RCP · RI)
      </text>

      {/* Static UC internal wiring */}
      {/* Reloj -> Secuenciador -> Microprograma */}
      <path
        d="M 202 180 L 214 180"
        stroke={isActive('uc-clock') && isActive('uc-sequencer') ? accent : mutedWire}
        strokeWidth={isActive('uc-clock') && isActive('uc-sequencer') ? 2.2 : 1.4}
        markerEnd={isActive('uc-clock') && isActive('uc-sequencer') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
      />
      <path
        d="M 422 180 L 434 180"
        stroke={isActive('uc-sequencer') && isActive('uc-microprogram') ? accent : mutedWire}
        strokeWidth={isActive('uc-sequencer') && isActive('uc-microprogram') ? 2.2 : 1.4}
        markerEnd={isActive('uc-sequencer') && isActive('uc-microprogram') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
      />
      {/* Decodificador -> Secuenciador */}
      <path
        d="M 583 242 L 583 226 L 320 226 L 320 218"
        fill="none"
        stroke={isActive('uc-decoder') && isActive('uc-sequencer') ? accent : mutedWire}
        strokeWidth={isActive('uc-decoder') && isActive('uc-sequencer') ? 2 : 1.2}
        strokeDasharray="4 3"
        markerEnd={isActive('uc-decoder') && isActive('uc-sequencer') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
      />

      {/* UC Row 1 Cards */}
      {/* Reloj */}
      {(() => {
        const id: ComponentId = 'uc-clock';
        const box = COMPONENT_BOXES[id]!;
        const vis = getBoxVisuals(id);
        return (
          <g onClick={() => onSelectComponent(id)} className="cursor-pointer">
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              rx={10}
              fill={vis.fill}
              stroke={vis.stroke}
              strokeWidth={vis.strokeWidth}
            />
            <text x={box.x + 12} y={box.y + 21} fill={vis.active ? accent : textPrimary} fontSize={11.5} fontWeight={700}>
              Reloj (CLK)
            </text>
            <text x={box.x + 12} y={box.y + 35} fill={textSecondary} fontSize={9.5}>
              Sincroniza ciclos
            </text>
            {/* Square clock wave SVG */}
            <path
              d={`M ${box.x + 14} ${box.y + 56} h 14 v -10 h 14 v 10 h 14 v -10 h 14 v 10 h 14 v -10 h 14 v 10 h 14`}
              fill="none"
              stroke={vis.active ? accent : mutedWire}
              strokeWidth={1.8}
              strokeDasharray={vis.active ? '6 3' : undefined}
              className={vis.active ? 'animate-flow-dash' : undefined}
            />
          </g>
        );
      })()}

      {/* Secuenciador */}
      {(() => {
        const id: ComponentId = 'uc-sequencer';
        const box = COMPONENT_BOXES[id]!;
        const vis = getBoxVisuals(id);
        return (
          <g onClick={() => onSelectComponent(id)} className="cursor-pointer">
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              rx={10}
              fill={vis.fill}
              stroke={vis.stroke}
              strokeWidth={vis.strokeWidth}
            />
            <text x={box.x + 12} y={box.y + 21} fill={vis.active ? accent : textPrimary} fontSize={11.5} fontWeight={700}>
              Secuenciador
            </text>
            <text x={box.x + 12} y={box.y + 35} fill={textSecondary} fontSize={9.5}>
              Ordena fases y señales
            </text>
            <rect x={box.x + 10} y={box.y + 42} width={box.w - 20} height={18} rx={5} fill={dark ? '#090E1A' : '#F1F5F9'} />
            <text x={box.x + 16} y={box.y + 54} fill={vis.active ? accent : textSecondary} fontSize={9.5} fontWeight={600} fontFamily="JetBrains Mono, monospace">
              Pulso T{step.id} · Fase {step.phase} ({phase.code})
            </text>
          </g>
        );
      })()}

      {/* Microprograma / Microórdenes */}
      {(() => {
        const id: ComponentId = 'uc-microprogram';
        const box = COMPONENT_BOXES[id]!;
        const vis = getBoxVisuals(id);
        return (
          <g onClick={() => onSelectComponent(id)} className="cursor-pointer">
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              rx={10}
              fill={vis.fill}
              stroke={vis.stroke}
              strokeWidth={vis.strokeWidth}
            />
            <text x={box.x + 12} y={box.y + 21} fill={vis.active ? accent : textPrimary} fontSize={11.5} fontWeight={700}>
              Microprograma / Microórdenes
            </text>
            <text x={box.x + 12} y={box.y + 35} fill={textSecondary} fontSize={9.5}>
              Memoria de control y señales μOp
            </text>
            <rect x={box.x + 10} y={box.y + 42} width={box.w - 20} height={18} rx={5} fill={dark ? '#090E1A' : '#F1F5F9'} />
            <text x={box.x + 16} y={box.y + 54} fill={vis.active ? accent : textSecondary} fontSize={9.2} fontWeight={600} fontFamily="JetBrains Mono, monospace">
              {step.microOrder.length > 31 ? `${step.microOrder.slice(0, 30)}…` : step.microOrder}
            </text>
          </g>
        );
      })()}

      {/* UC Row 2 Cards */}
      {renderSimpleCard(
        'uc-pc',
        'Contador de Programa (RCP)',
        'Dirección sig. instrucción (+1)',
        `RCP: ${step.state.rcp}`,
        changedSet.has('rcp')
      )}
      {renderSimpleCard(
        'uc-ir',
        'Registro de Instrucción (RI)',
        'Almacena instrucción en curso',
        step.state.riUc,
        changedSet.has('riUc')
      )}
      {renderSimpleCard(
        'uc-decoder',
        'Decodificador',
        'Interpreta opcode / dirección',
        step.destId === 'uc-decoder' ? `Decod: ${step.state.riUc}` : 'Listo (Opcode)',
        step.destId === 'uc-decoder'
      )}

      {/* ==================== UAL / ALU SUB-CONTAINER ==================== */}
      <rect
        x={42}
        y={406}
        width={652}
        height={282}
        rx={13}
        fill={dark ? 'rgba(6, 78, 59, 0.22)' : 'rgba(236, 253, 245, 0.58)'}
        stroke={dark ? '#065F46' : '#A7F3D0'}
        strokeWidth={1.4}
      />
      <text
        x={58}
        y={428}
        fill={dark ? '#6EE7B7' : '#047857'}
        fontSize={11}
        fontWeight={700}
        letterSpacing="0.04em"
      >
        UAL / ALU · UNIDAD ARITMÉTICO-LÓGICA (Caché · Reg. Entrada · Circ. Operacional · FPU · Reg. Estado · Acumulador)
      </text>

      {/* Static UAL internal wiring */}
      <path
        d="M 254 495 L 266 495"
        stroke={isActive('alu-cache') && isActive('alu-input') ? accent : mutedWire}
        strokeWidth={1.5}
        markerEnd={isActive('alu-cache') && isActive('alu-input') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
      />
      <path
        d="M 470 495 L 482 495"
        stroke={isActive('alu-input') && isActive('alu-opcircuit') ? accent : mutedWire}
        strokeWidth={1.5}
        markerEnd={isActive('alu-input') && isActive('alu-opcircuit') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
      />
      <path
        d="M 583 546 L 583 562"
        stroke={isActive('alu-opcircuit') && isActive('alu-acc') ? accent : mutedWire}
        strokeWidth={1.5}
        markerEnd={isActive('alu-opcircuit') && isActive('alu-acc') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
      />
      {/* OpCircuit -> Status Flags */}
      <path
        d="M 486 520 L 478 520 L 478 614 L 472 614"
        fill="none"
        stroke={isActive('alu-opcircuit') && isActive('alu-status') ? accent : mutedWire}
        strokeWidth={1.4}
        strokeDasharray="3 3"
      />
      {/* FPU <-> OpCircuit / Status */}
      <path
        d="M 254 617 L 266 617"
        stroke={isActive('alu-fpu') ? accent : mutedWire}
        strokeWidth={1.4}
        strokeDasharray="3 3"
      />

      {/* UAL Cards */}
      {renderSimpleCard(
        'alu-cache',
        'Memoria Caché (L1)',
        'Acceso rápido inst. y datos',
        step.state.cache,
        changedSet.has('cache')
      )}
      {renderSimpleCard(
        'alu-input',
        'Registros de Entrada',
        'Operandos para la UAL (REN)',
        `REN: ${step.state.ren}`,
        changedSet.has('ren')
      )}
      {renderSimpleCard(
        'alu-opcircuit',
        'Circuito Operacional',
        'Cálculo aritmético y lógico',
        step.destId === 'alu-opcircuit' || step.originId === 'alu-opcircuit'
          ? 'Operando: SUMA'
          : 'En espera',
        step.destId === 'alu-opcircuit'
      )}
      {renderSimpleCard(
        'alu-fpu',
        'FPU (Coma Flotante)',
        'Cálculos reales / decimales',
        step.state.fpu,
        changedSet.has('fpu')
      )}
      {renderSimpleCard(
        'alu-status',
        'Registro de Estado',
        'Banderas (Z, C, N, V)',
        step.state.flags,
        changedSet.has('flags')
      )}
      {renderSimpleCard(
        'alu-acc',
        'Acumulador (AC)',
        'Resultado parcial y final',
        `AC: ${step.state.ac}`,
        changedSet.has('ac')
      )}

      {/* ==================== SYSTEM BUSES CORRIDOR ==================== */}
      <g>
        <text
          x={784}
          y={104}
          textAnchor="middle"
          fill={textSecondary}
          fontSize={10}
          fontWeight={700}
          letterSpacing="0.06em"
        >
          BUSES DEL SISTEMA
        </text>

        {/* Bus de Control */}
        <path
          d="M 708 180 L 848 180"
          fill="none"
          stroke={isActive('bus-ctrl') ? accent : mutedWire}
          strokeWidth={isActive('bus-ctrl') ? 3.2 : 1.8}
          strokeDasharray={isActive('bus-ctrl') ? '8 5' : undefined}
          className={isActive('bus-ctrl') ? 'animate-flow-dash' : undefined}
          markerEnd={isActive('bus-ctrl') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
        />
        <rect
          x={722}
          y={144}
          width={124}
          height={26}
          rx={7}
          fill={isActive('bus-ctrl') ? softBg : surface}
          stroke={isActive('bus-ctrl') ? accent : strokeBase}
          strokeWidth={1.1}
        />
        <text x={784} y={160.5} textAnchor="middle" fill={isActive('bus-ctrl') ? accent : textPrimary} fontSize={9.8} fontWeight={700}>
          Bus de Control
        </text>
        <text x={784} y={197} textAnchor="middle" fill={isActive('bus-ctrl') ? accent : textSecondary} fontSize={8.8} fontFamily="JetBrains Mono, monospace">
          Microórdenes / R·W
        </text>

        {/* Bus de Direcciones */}
        <path
          d="M 708 344 L 848 344"
          fill="none"
          stroke={isActive('bus-addr') ? accent : mutedWire}
          strokeWidth={isActive('bus-addr') ? 3.2 : 1.8}
          strokeDasharray={isActive('bus-addr') ? '8 5' : undefined}
          className={isActive('bus-addr') ? 'animate-flow-dash' : undefined}
          markerEnd={isActive('bus-addr') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
        />
        <rect
          x={718}
          y={308}
          width={132}
          height={26}
          rx={7}
          fill={isActive('bus-addr') ? softBg : surface}
          stroke={isActive('bus-addr') ? accent : strokeBase}
          strokeWidth={1.1}
        />
        <text x={784} y={324.5} textAnchor="middle" fill={isActive('bus-addr') ? accent : textPrimary} fontSize={9.8} fontWeight={700}>
          Bus de Direcciones
        </text>
        <text x={784} y={361} textAnchor="middle" fill={isActive('bus-addr') ? accent : textSecondary} fontSize={8.8} fontFamily="JetBrains Mono, monospace">
          {isActive('bus-addr') ? `Dir → ${step.state.rd}` : 'Unidireccional →'}
        </text>

        {/* Bus de Datos */}
        <path
          d="M 708 548 L 848 548"
          fill="none"
          stroke={isActive('bus-data') ? accent : mutedWire}
          strokeWidth={isActive('bus-data') ? 3.2 : 1.8}
          strokeDasharray={isActive('bus-data') ? '8 5' : undefined}
          className={isActive('bus-data') ? 'animate-flow-dash' : undefined}
          markerEnd={isActive('bus-data') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
          markerStart={isActive('bus-data') ? 'url(#vnArrowAccent)' : 'url(#vnArrowMuted)'}
        />
        <rect
          x={726}
          y={512}
          width={116}
          height={26}
          rx={7}
          fill={isActive('bus-data') ? softBg : surface}
          stroke={isActive('bus-data') ? accent : strokeBase}
          strokeWidth={1.1}
        />
        <text x={784} y={528.5} textAnchor="middle" fill={isActive('bus-data') ? accent : textPrimary} fontSize={9.8} fontWeight={700}>
          Bus de Datos
        </text>
        <text x={784} y={565} textAnchor="middle" fill={isActive('bus-data') ? accent : textSecondary} fontSize={8.8} fontFamily="JetBrains Mono, monospace">
          Bidireccional ↔
        </text>
      </g>

      {/* ==================== RAM OUTER CONTAINER ==================== */}
      <rect
        x={854}
        y={78}
        width={362}
        height={628}
        rx={16}
        fill={dark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.92)'}
        stroke={strokeBase}
        strokeWidth={1.6}
        filter="url(#vnShadow)"
      />
      <rect
        x={874}
        y={88}
        width={322}
        height={22}
        rx={6}
        fill={dark ? '#1E293B' : '#FEF3C7'}
      />
      <text
        x={1035}
        y={102.5}
        textAnchor="middle"
        fill={dark ? '#FBBF24' : '#B45309'}
        fontSize={10.5}
        fontWeight={700}
        letterSpacing="0.04em"
      >
        MEMORIA PRINCIPAL (RAM) · PROGRAMA Y DATOS
      </text>

      {/* RAM: Registro de Direcciones (RD) */}
      {renderSimpleCard(
        'ram-rd',
        'Registro de Direcciones (RD / MAR)',
        'Recibe dirección de la posición RAM a acceder',
        `RD: ${step.state.rd}`,
        changedSet.has('rd')
      )}

      {/* RAM: Selector de Memoria */}
      {renderSimpleCard(
        'ram-selector',
        'Selector de Memoria (RAM)',
        'Decodifica RD y habilita Lectura / Escritura',
        step.id === 32 || step.id === 34
          ? `ESCRITURA en ${step.state.rd}`
          : step.destId === 'ram-selector' || step.originId === 'ram-selector'
          ? `LECTURA en ${step.state.rd}`
          : `Posición: ${step.state.rd}`,
        step.destId === 'ram-selector' || step.originId === 'ram-selector'
      )}

      {/* RAM: Celdas de Memoria */}
      {(() => {
        const box = COMPONENT_BOXES['ram-cells']!;
        return (
          <g onClick={() => onSelectComponent('ram-cells')} className="cursor-pointer">
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              rx={10}
              fill={surfaceSub}
              stroke={isActive('ram-cells') ? accent : strokeBase}
              strokeWidth={isActive('ram-cells') ? 1.8 : 1.2}
            />
            <text x={box.x + 12} y={box.y + 18} fill={textSecondary} fontSize={9.4} fontWeight={700} letterSpacing="0.04em">
              CELDAS DE MEMORIA RAM (ÚNICA)
            </text>
            {ramCells.map((cell, idx) => {
              const rowY = box.y + 26 + idx * 26.5;
              const isRowActive = highlightedRamAddr === cell.addr;
              const isResultChanged = cell.addr === '0x0012' && changedSet.has('ramResult');
              return (
                <g key={cell.addr}>
                  <rect
                    x={box.x + 10}
                    y={rowY}
                    width={box.w - 20}
                    height={22.5}
                    rx={5}
                    fill={
                      isRowActive || isResultChanged
                        ? softBg
                        : dark
                        ? '#111827'
                        : '#FFFFFF'
                    }
                    stroke={isRowActive || isResultChanged ? accent : strokeBase}
                    strokeWidth={isRowActive || isResultChanged ? 1.5 : 0.8}
                  />
                  <text
                    x={box.x + 18}
                    y={rowY + 14.5}
                    fill={isRowActive || isResultChanged ? accent : textSecondary}
                    fontSize={9.5}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {cell.addr}
                  </text>
                  <text
                    x={box.x + 76}
                    y={rowY + 14.5}
                    fill={isRowActive || isResultChanged ? textPrimary : textSecondary}
                    fontSize={9.8}
                    fontWeight={isRowActive || isResultChanged ? 700 : 500}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {cell.label}
                  </text>
                  <text
                    x={box.x + box.w - 18}
                    y={rowY + 14}
                    textAnchor="end"
                    fill={cell.tag === 'RES' ? (dark ? '#FB7185' : '#E11D48') : textSecondary}
                    fontSize={8.2}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {cell.tag}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })()}

      {/* RAM: Registro de Intercambio (RI) */}
      {renderSimpleCard(
        'ram-ri',
        'Registro de Intercambio (RI / MDR)',
        'Búfer de lectura/escritura hacia CPU',
        `RI(RAM): ${step.state.riRam}`,
        changedSet.has('riRam')
      )}

      {/* ==================== ACTIVE TRANSFER OVERLAY PATH (ORIGEN -> DESTINO) ==================== */}
      {transfer && (
        <g pointerEvents="none">
          {/* Glow underlay */}
          <path
            d={transfer.d}
            fill="none"
            stroke={destColor}
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.18}
          />
          {/* Animated dashed transfer line */}
          <path
            d={transfer.d}
            fill="none"
            stroke={step.originId === step.destId ? accent : destColor}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="9 6"
            className="animate-flow-dash"
            markerEnd={step.originId === step.destId ? 'url(#vnArrowAccent)' : 'url(#vnArrowDest)'}
          />
        </g>
      )}
    </svg>
  );
};
