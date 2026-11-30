import React, { useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Cpu,
  MemoryStick,
  Network,
} from 'lucide-react';
import { ComponentId } from '../data/vonNeumannData';

interface GlossarySectionProps {
  dark: boolean;
  onSelectComponent: (id: ComponentId) => void;
}

type GroupFilter = 'ALL' | 'UC' | 'UAL' | 'RAM' | 'BUS';

interface GlossaryEntry {
  id: ComponentId;
  group: GroupFilter;
  acronym: string;
  name: string;
  definition: string;
  functionInCycle: string;
  example: string;
}

const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  // ==================== UC · UNIDAD DE CONTROL ====================
  {
    id: 'uc-clock',
    group: 'UC',
    acronym: 'CLK',
    name: 'Reloj',
    definition:
      'Generador de pulsos electrónicos periódicos que marca el ritmo de trabajo de la CPU. Cada pulso (ciclo de reloj) sincroniza cuándo los registros capturan datos y cuándo las microórdenes se activan.',
    functionInCycle:
      'Sincroniza las cinco fases: sin sus pulsos, la UC no podría emitir las microórdenes en el orden correcto (buscar → decodificar → buscar datos → ejecutar → escribir).',
    example: 'Un reloj de 3 GHz genera 3.000 millones de pulsos por segundo.',
  },
  {
    id: 'uc-sequencer',
    group: 'UC',
    acronym: 'SEQ',
    name: 'Secuenciador',
    definition:
      'Circuito de la UC que determina el orden temporal de las microórdenes. Recibe el estado actual del ciclo y decide qué microoperación debe ejecutarse en cada pulso de reloj.',
    functionInCycle:
      'Dirige la secuencia RCP → RD → Selector → RI(RAM) → RI(UC) y decide cuándo pasar a la siguiente fase del ciclo de instrucción.',
    example: 'Pulso T1: RD ← RCP · Pulso T2: RCP ← RCP + 1 · Pulso T3: Lectura en RAM.',
  },
  {
    id: 'uc-microprogram',
    group: 'UC',
    acronym: 'μProg',
    name: 'Microprograma y Microórdenes',
    definition:
      'El microprograma es un programa interno almacenado en una memoria de control que contiene las microórdenes: señales binarias elementales que activan puertas lógicas, habilitan registros y controlan los buses para ejecutar cada instrucción.',
    functionInCycle:
      'Cada una de las filas de la tabla del simulador es una microorden emitida aquí, como "μOrden: RD ← [RCP]" o "μOrden: AC ← Salida del Circuito Operacional".',
    example: 'La instrucción SUMA se descompone en ~40 microórdenes repartidas en las 5 fases.',
  },
  {
    id: 'uc-decoder',
    group: 'UC',
    acronym: 'DEC',
    name: 'Decodificador',
    definition:
      'Circuito combinacional de la UC que interpreta el contenido del Registro de Instrucción. Extrae el código de operación (opcode) y los campos de direccionamiento para identificar qué debe hacer la CPU.',
    functionInCycle:
      'En la Fase 2 lee el opcode; en la Fase 4 extrae la posición del Dato 1; en la Fase 5 interpreta el operador Resultado y la orden de finalización (FIN / HALT).',
    example: 'El patrón "0001" se decodifica como SUMA, "0010" como RESTA y "1111" como FIN.',
  },
  {
    id: 'uc-ir',
    group: 'UC',
    acronym: 'RI / IR',
    name: 'Registro de Instrucción',
    definition:
      'Registro interno de la UC que almacena temporalmente la instrucción (u operando en curso) traída desde la memoria principal a través del Registro de Intercambio de la RAM.',
    functionInCycle:
      'En la Fase 1 contiene la instrucción leída; en Fases 3 y 4 recibe la referencia del dato; el Decodificador lo consulta para continuar el ciclo.',
    example: 'Contenido típico durante el simulador: "COD: SUMA [0x10]" o "DATO1 [0x11]".',
  },
  {
    id: 'uc-pc',
    group: 'UC',
    acronym: 'RCP / PC',
    name: 'Registro Contador de Programa',
    definition:
      'Registro de la UC que guarda la dirección de memoria de la siguiente palabra (instrucción u operando) a leer. Se incrementa automáticamente tras cada búsqueda para avanzar por el programa.',
    functionInCycle:
      'Origen de las direcciones enviadas al Registro de Direcciones (RD) de la RAM en las Fases 1, 3 y 5. Tras cada transferencia se incrementa en 1 (RCP ← RCP + 1).',
    example: 'En el simulador evoluciona: 0x0001 → 0x0002 → 0x0003 → 0x0004 → 0x0005.',
  },

  // ==================== UAL · UNIDAD ARITMÉTICO-LÓGICA ====================
  {
    id: 'alu-fpu',
    group: 'UAL',
    acronym: 'FPU',
    name: 'Unidad de Coma Flotante',
    definition:
      'Subunidad especializada de la UAL que ejecuta operaciones con números reales en coma flotante (suma, resta, multiplicación, división y funciones trigonométricas) según el estándar IEEE 754.',
    functionInCycle:
      'Apoya al Circuito Operacional en la Fase 4 cuando la operación involucra decimales o notación científica; permanece inactiva en operaciones lógicas o enteras simples.',
    example: 'Calcular 3.1416 × 2.7182 en una sola operación de coma flotante.',
  },
  {
    id: 'alu-opcircuit',
    group: 'UAL',
    acronym: 'CO / OP',
    name: 'Circuito Operacional',
    definition:
      'Conjunto de circuitos digitales (sumadores, restadores, comparadores y puertas lógicas) que realizan materialmente la operación aritmética o lógica indicada por la instrucción.',
    functionInCycle:
      'En las Fases 2 y 4 opera el valor del Registro de Entrada con el Acumulador y produce el resultado que se guarda en el Acumulador, actualizando el Registro de Estado.',
    example: 'En el simulador: CO ← AC(5) + REN(10) = 15 (0x000F).',
  },
  {
    id: 'alu-status',
    group: 'UAL',
    acronym: 'PSW / Flags',
    name: 'Registro de Estado',
    definition:
      'Registro de un bit por bandera que resume el resultado de la última operación: Z (cero), C (acarreo), N (negativo) y V (desbordamiento). Permite decisiones condicionales en instrucciones posteriores.',
    functionInCycle:
      'Se actualiza en cada operación del Circuito Operacional (Fases 2 y 4). Las banderas determinan saltos condicionales y, en la finalización, la marca HALT=1 detiene el programa.',
    example: 'Tras sumar 5 + 10 = 15: Z=0, C=0, N=0, V=0 (resultado positivo sin acarreo).',
  },
  {
    id: 'alu-input',
    group: 'UAL',
    acronym: 'REN',
    name: 'Registros de Entrada',
    definition:
      'Registros temporales de la UAL que almacenan los operandos que se van a procesar antes de que el Circuito Operacional realice el cálculo. Aíslan la UAL de la lentitud de la memoria.',
    functionInCycle:
      'Reciben los valores del Registro de Intercambio (RI de la RAM) en las Fases 2 y 4 y los entregan al Circuito Operacional para iniciar la operación.',
    example: 'REN = 0x0005 (5) en Fase 2 y REN = 0x000A (10) en Fase 4.',
  },
  {
    id: 'alu-cache',
    group: 'UAL',
    acronym: 'L1',
    name: 'Memoria Caché',
    definition:
      'Memoria ultrarrápida situada dentro de la CPU que guarda copias de las instrucciones y datos más recientemente utilizados para reducir los accesos lentos a la memoria principal.',
    functionInCycle:
      'Se consulta en cada búsqueda de instrucción o dato (Fases 1, 3 y 4): si hay acierto (hit) la transferencia es inmediata; si hay fallo (miss) se lee la RAM y se actualiza la caché.',
    example: 'Lectura de RAM[0x0011] = 10 se almacena como L1[0x0011] = 0x000A.',
  },
  {
    id: 'alu-acc',
    group: 'UAL',
    acronym: 'AC',
    name: 'Acumulador',
    definition:
      'Registro principal de resultados de la UAL. Almacena tanto el resultado parcial de cada operación intermedia como el resultado final que será escrito en la Fase 5.',
    functionInCycle:
      'Guarda la salida del Circuito Operacional en Fases 2 y 4 y es el origen del dato que se transfiere al Registro de Intercambio de la RAM en la Fase 5 para su escritura.',
    example: 'Evolución en el simulador: AC = 0 → 5 → 15 (0x000F).',
  },

  // ==================== RAM · MEMORIA PRINCIPAL ====================
  {
    id: 'ram-rd',
    group: 'RAM',
    acronym: 'RD / MAR',
    name: 'Registro de Direcciones',
    definition:
      'Registro de la interfaz de la memoria principal que contiene la dirección física de la celda RAM que se desea leer o escribir. Recibe las direcciones desde la UC a través del Bus de Direcciones.',
    functionInCycle:
      'Recibe la dirección del RCP o del Registro de Instrucción en Fases 1, 3, 4 y 5, y la entrega al Selector de Memoria para localizar la posición exacta en RAM.',
    example: 'RD = 0x0012 apunta a la celda donde se guardará el resultado.',
  },
  {
    id: 'ram-selector',
    group: 'RAM',
    acronym: 'SEL',
    name: 'Selector de Memoria',
    definition:
      'Circuito decodificador de la RAM que interpreta el contenido del Registro de Direcciones y habilita (selecciona) exactamente una celda de memoria para una operación de lectura o escritura.',
    functionInCycle:
      'Activa la operación de Lectura en Fases 1, 2, 3, 4 y finalización; activa la Escritura en Fase 5 cuando llega el resultado desde el Registro de Intercambio.',
    example: 'Con RD = 0x0003 el selector habilita únicamente la celda "RES [0x12]" para escritura.',
  },
  {
    id: 'ram-ri',
    group: 'RAM',
    acronym: 'RI / MDR',
    name: 'Registro de Intercambio',
    definition:
      'Registro de búfer de la memoria principal por donde entran y salen todos los datos. Aísla la RAM de la CPU: toda lectura o escritura pasa primero por este registro.',
    functionInCycle:
      'En lecturas recibe el valor del Selector y lo envía al Registro de Instrucción (UC) o al Registro de Entrada (UAL). En escrituras recibe el Acumulador y lo entrega al Selector de Memoria.',
    example: 'Paso 34: RI(RAM) ← 0x000F (15) → RAM[0x0012] = 15.',
  },
  {
    id: 'ram-cells',
    group: 'RAM',
    acronym: 'RAM',
    name: 'Memoria Principal (Celdas)',
    definition:
      'Conjunto de celdas direccionables que almacena de forma unificada tanto las instrucciones del programa como los datos, característica esencial de la arquitectura de von Neumann (programa almacenado).',
    functionInCycle:
      'Es el origen de instrucciones y operandos en Fases 1, 2, 3 y 4, y el destino del resultado en Fase 5. Comparte el mismo bus con las instrucciones, lo que provoca el cuello de botella de von Neumann.',
    example: '0x0001-0x0004: instrucciones · 0x0010-0x0012: datos y resultado.',
  },

  // ==================== BUS · BUSES DEL SISTEMA ====================
  {
    id: 'bus-ctrl',
    group: 'BUS',
    acronym: 'Ctrl',
    name: 'Bus de Control',
    definition:
      'Conjunto de líneas que transporta las microórdenes y señales de sincronización (reloj, lectura READ, escritura WRITE, estado READY) entre la UC y todos los componentes del sistema.',
    functionInCycle:
      'Lleva la orden de Lectura al Selector de Memoria en cada búsqueda de instrucción o dato, y la orden de Escritura en la Fase 5.',
    example: 'μOrden "Bus Control = LECTURA · Sel(0x0011)" en la Fase 4.',
  },
  {
    id: 'bus-addr',
    group: 'BUS',
    acronym: 'Addr',
    name: 'Bus de Direcciones',
    definition:
      'Bus unidireccional que transporta la dirección de la posición de memoria a la que se desea acceder, desde el RCP o el Registro de Instrucción de la UC hacia el Registro de Direcciones de la RAM.',
    functionInCycle:
      'Transfiere las direcciones en las Fases 1, 3, 4 y 5 (por ejemplo RCP → RD, o bits de la posición del dato → RD).',
    example: 'Paso 1: RD ← [RCP = 0x0001] via Bus de Direcciones.',
  },
  {
    id: 'bus-data',
    group: 'BUS',
    acronym: 'Data',
    name: 'Bus de Datos',
    definition:
      'Bus bidireccional que transporta el contenido real (instrucciones, operandos y resultados) entre la memoria principal, la UC y la UAL. Su ancho determina cuántos bits viajan por ciclo.',
    functionInCycle:
      'Trae instrucciones y datos desde el RI de la RAM hacia el RI(UC) o el Registro de Entrada de la UAL (Fases 1, 2, 3 y 4) y lleva el resultado a la RAM en la Fase 5.',
    example: 'Paso 33: RI(RAM) ← [AC = 0x000F] via Bus de Datos.',
  },
];

const GROUP_META: Record<GroupFilter, { label: string; colorLight: string; colorDark: string; bgLight: string; bgDark: string; description: string; icon: React.ReactNode }> = {
  ALL: {
    label: 'Todos',
    colorLight: '#0F172A',
    colorDark: '#F8FAFC',
    bgLight: '#F1F5F9',
    bgDark: '#1E293B',
    description: '',
    icon: <BookOpen className="w-3.5 h-3.5" />,
  },
  UC: {
    label: 'UC · Unidad de Control',
    colorLight: '#1D4ED8',
    colorDark: '#93C5FD',
    bgLight: '#EFF6FF',
    bgDark: 'rgba(37, 99, 235, 0.16)',
    description:
      'Dirige y gobierna el ciclo: genera el ritmo (Reloj), ordena las operaciones (Secuenciador), emite señales (Microprograma), interpreta instrucciones (Decodificador) y mantiene el control del programa (RI y RCP).',
    icon: <Cpu className="w-3.5 h-3.5" />,
  },
  UAL: {
    label: 'UAL · Unidad Aritmético-Lógica',
    colorLight: '#047857',
    colorDark: '#6EE7B7',
    bgLight: '#ECFDF5',
    bgDark: 'rgba(5, 150, 105, 0.16)',
    description:
      'Ejecuta los cálculos: prepara operandos (Caché y Registros de Entrada), opera (Circuito Operacional y FPU), recuerda el estado (Registro de Estado) y guarda el resultado (Acumulador).',
    icon: <Cpu className="w-3.5 h-3.5" />,
  },
  RAM: {
    label: 'RAM · Memoria Principal',
    colorLight: '#B45309',
    colorDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: 'rgba(217, 119, 6, 0.16)',
    description:
      'Almacena de forma unificada el programa y los datos. Sus registros de interfaz (RD, Selector y RI) coordinan cada lectura y escritura con la CPU.',
    icon: <MemoryStick className="w-3.5 h-3.5" />,
  },
  BUS: {
    label: 'Buses del Sistema',
    colorLight: '#BE123C',
    colorDark: '#FDA4AF',
    bgLight: '#FFF1F2',
    bgDark: 'rgba(225, 29, 72, 0.16)',
    description:
      'Las tres carreteras de comunicación (Control, Direcciones y Datos) que conectan UC, UAL y RAM. Son compartidas por todas las fases del ciclo: la causa del cuello de botella de von Neumann.',
    icon: <Network className="w-3.5 h-3.5" />,
  },
};

export const GlossarySection: React.FC<GlossarySectionProps> = ({ dark, onSelectComponent }) => {
  const [activeGroup, setActiveGroup] = useState<GroupFilter>('ALL');
  const [expandedId, setExpandedId] = useState<ComponentId | null>('uc-pc');

  const filteredEntries =
    activeGroup === 'ALL'
      ? GLOSSARY_ENTRIES
      : GLOSSARY_ENTRIES.filter((e) => e.group === activeGroup);

  const meta = GROUP_META[activeGroup];

  return (
    <section
      id="glosario"
      className={`w-full border-t ${
        dark
          ? 'bg-[#0B1120] border-slate-800'
          : 'bg-slate-50 border-slate-200'
      }`}
    >
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2.5 mb-2">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                dark
                  ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                  : 'bg-blue-600 text-white'
              }`}
            >
              <BookOpen className="w-4.5 h-4.5" />
            </div>
            <div>
              <span
                className={`block text-[11px] font-semibold uppercase tracking-wider ${
                  dark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Referencia técnica
              </span>
              <h2 className="text-xl font-bold tracking-tight leading-tight">
                Glosario de componentes de la arquitectura
              </h2>
            </div>
          </div>
          <p
            className={`max-w-3xl text-sm leading-relaxed ${
              dark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            Definición y función de cada uno de los 17 componentes que intervienen en el
            ciclo de ejecución de von Neumann, agrupados por unidad: UC, UAL, RAM y Buses
            del sistema.
          </p>
        </div>

        {/* Group Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {(Object.keys(GROUP_META) as GroupFilter[]).map((groupKey) => {
            const g = GROUP_META[groupKey];
            const selected = activeGroup === groupKey;
            return (
              <button
                key={groupKey}
                onClick={() => {
                  setActiveGroup(groupKey);
                  setExpandedId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  selected
                    ? dark
                      ? 'bg-slate-800 text-white border-slate-700 shadow-2xs'
                      : 'bg-white text-slate-900 border-slate-300 shadow-2xs'
                    : dark
                    ? 'bg-slate-900/40 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                    : 'bg-white/60 text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                }`}
                style={
                  selected
                    ? {
                        borderColor: g.colorLight,
                        color: dark ? g.colorDark : g.colorLight,
                      }
                    : undefined
                }
              >
                {g.icon}
                <span>{g.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Group Description Banner */}
        {activeGroup !== 'ALL' && (
          <div
            className={`mb-6 rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${
              dark ? 'bg-slate-900/60 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600'
            }`}
            style={{
              borderColor: dark ? undefined : GROUP_META[activeGroup].bgLight,
              borderLeftColor: GROUP_META[activeGroup].colorLight,
              borderLeftWidth: 3,
            }}
          >
            <span className="font-semibold" style={{ color: dark ? GROUP_META[activeGroup].colorDark : GROUP_META[activeGroup].colorLight }}>
              {meta.label}:
            </span>{' '}
            {meta.description}
          </div>
        )}

        {/* Glossary Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredEntries.map((entry) => {
            const isExpanded = expandedId === entry.id;
            const g = GROUP_META[entry.group];
            const accentColor = dark ? g.colorDark : g.colorLight;
            const softBg = dark ? g.bgDark : g.bgLight;

            return (
              <article
                key={entry.id}
                className={`rounded-xl border overflow-hidden transition-all cursor-pointer ${
                  isExpanded
                    ? dark
                      ? 'bg-slate-900 border-slate-700 shadow-md'
                      : 'bg-white border-slate-300 shadow-md'
                    : dark
                    ? 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                    : 'bg-white/80 border-slate-200 hover:border-slate-300'
                }`}
                style={isExpanded ? { borderColor: accentColor } : undefined}
                onClick={() => setExpandedId(isExpanded ? null : entry.id)}
              >
                {/* Card Header */}
                <div className="px-4 pt-3.5 pb-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tracking-wide"
                          style={{ backgroundColor: softBg, color: accentColor }}
                        >
                          {entry.group}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-bold ${
                            dark ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {entry.acronym}
                        </span>
                      </div>
                      <h3
                        className={`mt-1.5 text-[14.5px] font-bold leading-snug ${
                          dark ? 'text-slate-50' : 'text-slate-900'
                        }`}
                      >
                        {entry.name}
                      </h3>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 mt-1 transition-transform ${
                        isExpanded ? 'rotate-90' : ''
                      } ${dark ? 'text-slate-500' : 'text-slate-400'}`}
                    />
                  </div>
                </div>

                {/* Collapsible Body */}
                {isExpanded && (
                  <div className="px-4 pb-4 space-y-3">
                    <p
                      className={`text-[12.5px] leading-relaxed ${
                        dark ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {entry.definition}
                    </p>

                    <div
                      className={`rounded-lg p-2.5 border ${
                        dark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <div
                        className="text-[10px] font-bold uppercase tracking-wider mb-1"
                        style={{ color: accentColor }}
                      >
                        Función en el ciclo
                      </div>
                      <p
                        className={`text-[12px] leading-relaxed ${
                          dark ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {entry.functionInCycle}
                      </p>
                    </div>

                    <div
                      className={`rounded-lg p-2.5 border font-mono text-[11.5px] leading-relaxed ${
                        dark
                          ? 'bg-[#090E1A] border-slate-800 text-slate-200'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className={dark ? 'text-slate-500' : 'text-slate-400'}>// </span>
                      {entry.example}
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectComponent(entry.id);
                        document
                          .getElementById('simulador')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        dark
                          ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                          : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      Ver este componente en el diagrama
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Footer note */}
        <p
          className={`mt-8 text-[11.5px] leading-relaxed ${
            dark ? 'text-slate-500' : 'text-slate-500'
          }`}
        >
          Los 17 componentes (6 en la UC, 6 en la UAL, 4 en RAM y 3 buses) aparecen representados
          e iluminados en el diagrama interactivo durante los 40 micro-pasos del simulador.
        </p>
      </div>
    </section>
  );
};
