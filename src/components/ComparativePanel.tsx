/**
 * ComparativePanel — panel inferior con la tabla comparativa.
 *
 * Refleja directamente la sección 8.3.2 de la tesis: las cuatro
 * variables dependientes evaluadas en los tres mecanismos.
 *
 *      Mecanismo            | Completitud | Coherencia | Trazabilidad | Tokens
 *      Texto plano          |  XX %       |  XX %      |  XX %        |  XXX
 *      Resumen estructurado |  XX %       |  XX %      |  XX %        |  XXX
 *      Cadena de razonam.   |  XX %       |  XX %      |  XX %        |  XXX
 *      Ganador              |  ✓ mech     |  ✓ mech    |  ✓ mech      |  ✓ mech
 *
 * Además incluye un mini desglose por sub-criterio para coherencia y
 * trazabilidad (los proxies automáticos), y la cobertura de factores
 * para completitud.
 */
import { useState } from "react";
import {
  MECHANISM_LABEL,
  MECHANISM_ORDER,
  TransferMechanism,
  type ComparativeReportEvent,
  type RunState,
} from "../types/protocol";

interface Props {
  comparativeReport: ComparativeReportEvent | null;
  runs: Record<TransferMechanism, RunState>;
}

type MetricKey = "completeness" | "coherence" | "traceability" | "efficiency_tokens";

interface MetricMeta {
  key: MetricKey;
  label: string;
  unit: string;
  higherIsBetter: boolean;
  description: string;
  isAutomatic: boolean;       // true = directa; false = proxy de rúbrica humana
}

const METRICS: MetricMeta[] = [
  {
    key: "completeness",
    label: "Completitud informativa",
    unit: "%",
    higherIsBetter: true,
    isAutomatic: true,
    description:
      "% de factores clave predefinidos del escenario mencionados en la recomendación final.",
  },
  {
    key: "coherence",
    label: "Coherencia lógica",
    unit: "%",
    higherIsBetter: true,
    isAutomatic: false,
    description:
      "Proxy automático: consistencia datos→conclusión, ausencia de contradicciones y alineación con restricciones. La rúbrica formal queda a cargo de evaluadores humanos.",
  },
  {
    key: "traceability",
    label: "Trazabilidad del razonamiento",
    unit: "%",
    higherIsBetter: true,
    isAutomatic: false,
    description:
      "Proxy automático: enumeración, justificadores, citación de candidatos y handoffs auditables. La rúbrica formal queda a cargo de evaluadores humanos.",
  },
  {
    key: "efficiency_tokens",
    label: "Eficiencia en tokens",
    unit: "tok",
    higherIsBetter: false,
    isAutomatic: true,
    description:
      "Tokens totales (input + output) consumidos en la interacción completa: consulta Operaciones + respuesta RRHH + recomendación final.",
  },
];

export function ComparativePanel({ comparativeReport, runs }: Props) {
  const [openInfo, setOpenInfo] = useState<MetricKey | null>(null);

  const evaluations = MECHANISM_ORDER.map((m) => runs[m].evaluation);
  const allDone = evaluations.every((e) => e !== null);

  return (
    <div className="panel">
      {/* Header */}
      <div className="border-b border-ink-700/60 px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
              Variables dependientes · Sección 8.3.2
            </p>
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Análisis comparativo de los tres mecanismos
            </h3>
          </div>
          {allDone && comparativeReport && (
            <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-emerald-300">
              ● Evaluación completa
            </span>
          )}
        </div>
      </div>

      {/* Tabla principal */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-ink-700/40">
          <thead className="bg-ink-800/40">
            <tr>
              <th className="px-5 py-3 text-left font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
                Mecanismo
              </th>
              {METRICS.map((m) => (
                <th
                  key={m.key}
                  className="px-3 py-3 text-right font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500"
                >
                  <button
                    className="group inline-flex items-center gap-1.5 text-right hover:text-slate-300"
                    onClick={() =>
                      setOpenInfo(openInfo === m.key ? null : m.key)
                    }
                    title={m.description}
                  >
                    <span>{m.label}</span>
                    {!m.isAutomatic && (
                      <span
                        className="font-mono text-[9px] text-amber-400"
                        title="Proxy automático — la rúbrica formal la aplica un evaluador humano"
                      >
                        proxy
                      </span>
                    )}
                  </button>
                </th>
              ))}
              <th className="px-3 py-3 text-right font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
                Tiempo
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-700/40">
            {MECHANISM_ORDER.map((mech) => {
              const ev = runs[mech].evaluation;
              const isPending = runs[mech].status === "pending";
              const isRunning = runs[mech].status === "running";
              return (
                <tr
                  key={mech}
                  className={`${
                    isRunning ? "bg-amber-500/5" : ""
                  } transition-colors`}
                >
                  <td className="px-5 py-3 align-middle">
                    <div className="flex items-center gap-2">
                      <MechanismDot mechanism={mech} />
                      <span className="font-display text-sm font-semibold text-slate-100">
                        {MECHANISM_LABEL[mech]}
                      </span>
                    </div>
                  </td>
                  {METRICS.map((m) => (
                    <td
                      key={m.key}
                      className="px-3 py-3 text-right align-middle font-mono text-sm tabular-nums"
                    >
                      {ev ? (
                        <ScoreCell
                          value={ev[m.key] as number}
                          unit={m.unit}
                          isWinner={
                            comparativeReport?.winner_per_metric[m.key] === mech
                          }
                          higherIsBetter={m.higherIsBetter}
                        />
                      ) : isRunning ? (
                        <span className="font-mono text-xs text-amber-300">
                          ●●●
                        </span>
                      ) : isPending ? (
                        <span className="text-slate-700">—</span>
                      ) : (
                        <span className="text-slate-700">—</span>
                      )}
                    </td>
                  ))}
                  <td className="px-3 py-3 text-right align-middle font-mono text-xs tabular-nums text-slate-400">
                    {ev ? `${ev.elapsed_seconds.toFixed(1)}s` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Descripción expandida si se hizo click en una métrica */}
      {openInfo && (
        <div className="animate-fade-up border-t border-ink-700/60 bg-ink-950/40 px-5 py-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
            {METRICS.find((m) => m.key === openInfo)?.label}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {METRICS.find((m) => m.key === openInfo)?.description}
          </p>
        </div>
      )}

      {/* Sub-paneles de desglose */}
      {allDone && (
        <div className="grid grid-cols-1 gap-4 border-t border-ink-700/60 p-5 lg:grid-cols-3">
          <FactorsCoverageCard runs={runs} />
          <BreakdownCard
            title="Coherencia · sub-criterios"
            runs={runs}
            getter={(ev) => ev.details.coherence_breakdown}
            note="Cada criterio en escala 0–1. Promedio = score reportado."
          />
          <BreakdownCard
            title="Trazabilidad · sub-criterios"
            runs={runs}
            getter={(ev) => ev.details.traceability_breakdown}
            note="Cada criterio en escala 0–1. Promedio = score reportado."
          />
        </div>
      )}

      {/* Pie metodológico */}
      <div className="border-t border-ink-700/60 px-5 py-3">
        <p className="font-mono text-[10px] leading-relaxed text-slate-500">
          <span className="text-slate-400">Nota metodológica:</span>{" "}
          completitud y eficiencia en tokens son medidas <em>directas</em>{" "}
          conforme a la operacionalización. Coherencia y trazabilidad
          (etiquetadas como <span className="text-amber-400">proxy</span>) son
          aproximaciones cuantitativas para visualización en tiempo real;{" "}
          <span className="text-slate-300">
            la rúbrica formal con evaluadores humanos
          </span>{" "}
          es la fuente válida para el reporte final de tesis.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SUBCOMPONENTES
// ---------------------------------------------------------------------------

function MechanismDot({ mechanism }: { mechanism: TransferMechanism }) {
  const color =
    mechanism === TransferMechanism.PLAIN_TEXT
      ? "bg-slate-400"
      : mechanism === TransferMechanism.STRUCTURED_SUMMARY
      ? "bg-emerald-400"
      : "bg-amber-400";
  return <span className={`h-2 w-2 rounded-full ${color}`} />;
}

function ScoreCell({
  value,
  unit,
  isWinner,
  higherIsBetter,
}: {
  value: number;
  unit: string;
  isWinner: boolean;
  higherIsBetter: boolean;
}) {
  const formatted =
    unit === "%"
      ? `${value.toFixed(1)}%`
      : `${Math.round(value).toLocaleString()} ${unit}`;
  return (
    <span
      className={`inline-flex items-center gap-1.5 ${
        isWinner ? "text-emerald-300" : "text-slate-200"
      }`}
    >
      {isWinner && (
        <span
          className="text-emerald-400"
          title={
            higherIsBetter
              ? "Mejor desempeño (mayor)"
              : "Mejor desempeño (menor — más eficiente)"
          }
        >
          ★
        </span>
      )}
      {formatted}
    </span>
  );
}

function FactorsCoverageCard({
  runs,
}: {
  runs: Record<TransferMechanism, RunState>;
}) {
  return (
    <div className="rounded-lg border border-ink-700/60 bg-ink-800/30 p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
        Completitud · cobertura por factor
      </p>
      <p className="mt-0.5 text-[10px] text-slate-600">
        Cada celda: ✓ = factor cubierto · — = no cubierto
      </p>
      <div className="mt-3 space-y-2">
        {(() => {
          const sample = MECHANISM_ORDER.find((m) => runs[m].evaluation);
          if (!sample) return null;
          const factors = runs[sample].evaluation!.details.factors_detail;
          return factors.map((f) => (
            <div
              key={f.label}
              className="flex items-center justify-between gap-2 border-b border-ink-700/30 pb-1"
            >
              <span className="font-mono text-[11px] text-slate-300">
                {f.label}
              </span>
              <div className="flex gap-3">
                {MECHANISM_ORDER.map((m) => {
                  const ev = runs[m].evaluation;
                  const factor = ev?.details.factors_detail.find(
                    (x) => x.label === f.label
                  );
                  return (
                    <span
                      key={m}
                      className={`w-4 text-center font-mono text-[11px] ${
                        factor?.covered ? "text-emerald-400" : "text-slate-700"
                      }`}
                      title={MECHANISM_LABEL[m]}
                    >
                      {factor?.covered ? "✓" : "—"}
                    </span>
                  );
                })}
              </div>
            </div>
          ));
        })()}
      </div>
      <div className="mt-3 flex justify-end gap-3 font-mono text-[9px] uppercase tracking-widest">
        {MECHANISM_ORDER.map((m) => (
          <span key={m} className="flex items-center gap-1 text-slate-500">
            <MechanismDot mechanism={m} />
            <span className="hidden sm:inline">
              {m.split("_")[0].slice(0, 3)}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

function BreakdownCard({
  title,
  runs,
  getter,
  note,
}: {
  title: string;
  runs: Record<TransferMechanism, RunState>;
  getter: (ev: NonNullable<RunState["evaluation"]>) => Record<string, number>;
  note: string;
}) {
  const sample = MECHANISM_ORDER.find((m) => runs[m].evaluation);
  if (!sample) return null;
  const sampleBreakdown = getter(runs[sample].evaluation!);
  const keys = Object.keys(sampleBreakdown);

  return (
    <div className="rounded-lg border border-ink-700/60 bg-ink-800/30 p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
        {title}
      </p>
      <p className="mt-0.5 text-[10px] text-slate-600">{note}</p>
      <div className="mt-3 space-y-2">
        {keys.map((k) => (
          <div
            key={k}
            className="flex items-center justify-between gap-2 border-b border-ink-700/30 pb-1"
          >
            <span className="font-mono text-[11px] text-slate-300">{k}</span>
            <div className="flex gap-3">
              {MECHANISM_ORDER.map((m) => {
                const ev = runs[m].evaluation;
                const v = ev ? getter(ev)[k] : null;
                return (
                  <span
                    key={m}
                    className="w-10 text-right font-mono text-[11px] tabular-nums text-slate-200"
                  >
                    {v !== null && v !== undefined ? v.toFixed(2) : "—"}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
