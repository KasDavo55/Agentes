/**
 * MetricsPanel: panel inferior derecho con las métricas del experimento.
 *
 * Refleja directamente las variables del objetivo específico 3:
 *   - Eficiencia (tokens IN/OUT/handoff, tiempo)
 *   - Resultado: empleados seleccionados.
 */
import type { MetricsEvent } from "../types/protocol";

interface Props {
  metrics: MetricsEvent | null;
  selectedEmployees: string[];
  finalRecommendation: string | null;
}

export function MetricsPanel({
  metrics,
  selectedEmployees,
  finalRecommendation,
}: Props) {
  return (
    <div className="panel">
      <div className="border-b border-ink-700/60 px-5 py-3.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
          Evaluation Metrics
        </p>
        <h3 className="font-display text-sm font-semibold text-slate-100">
          Resultados de la sesión
        </h3>
      </div>

      <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
        <Stat
          label="Tokens IN"
          value={metrics?.total_tokens_in ?? "—"}
          accent="text-ops"
        />
        <Stat
          label="Tokens OUT"
          value={metrics?.total_tokens_out ?? "—"}
          accent="text-hr"
        />
        <Stat
          label="Handoff tokens"
          value={metrics?.handoff_tokens ?? "—"}
          accent="text-emerald-300"
        />
        <Stat
          label="Tiempo (s)"
          value={
            metrics?.elapsed_seconds != null
              ? metrics.elapsed_seconds.toFixed(2)
              : "—"
          }
          accent="text-amber-300"
        />
      </div>

      {finalRecommendation && (
        <div className="border-t border-ink-700/60 px-5 py-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            Recomendación final
          </p>

          {selectedEmployees.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {selectedEmployees.map((id) => (
                <span
                  key={id}
                  className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 font-mono text-[11px] text-emerald-300"
                >
                  {id}
                </span>
              ))}
            </div>
          )}

          <pre className="scrollbar-thin mt-3 max-h-56 overflow-auto whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-slate-200">
            {finalRecommendation}
          </pre>
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent: string;
}) {
  return (
    <div className="rounded-lg border border-ink-700/60 bg-ink-800/40 p-3">
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
        {label}
      </div>
      <div className={`mt-1 font-display text-2xl font-bold ${accent}`}>
        {value}
      </div>
    </div>
  );
}
