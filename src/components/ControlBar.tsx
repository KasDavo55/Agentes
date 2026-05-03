/**
 * ControlBar: panel de control superior.
 *
 *   - Selección de escenario.
 *   - Toggle "use_real_llm" (si hay claves configuradas).
 *   - Botones Run / Reset.
 *
 * El selector de mecanismo fue removido: cada ejecución corre los TRES
 * mecanismos en secuencia automáticamente para producir el análisis
 * comparativo de la sección 8.3.2 de la tesis.
 */
import {
  type Scenario,
  type SessionState,
} from "../types/protocol";

interface Props {
  scenarios: Scenario[];
  scenarioId: string;
  setScenarioId: (id: string) => void;
  useRealLlm: boolean;
  setUseRealLlm: (b: boolean) => void;
  state: SessionState;
  onRun: () => void;
  onReset: () => void;
}

export function ControlBar(props: Props) {
  const {
    scenarios,
    scenarioId,
    setScenarioId,
    useRealLlm,
    setUseRealLlm,
    state,
    onRun,
    onReset,
  } = props;

  const isRunning = state.status === "running";

  return (
    <div className="panel">
      <div className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-1.5 lg:w-96">
          <label className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            Escenario de prueba
          </label>
          <select
            value={scenarioId}
            onChange={(e) => setScenarioId(e.target.value)}
            disabled={isRunning}
            className="rounded-lg border border-ink-700/60 bg-ink-800/60 px-3 py-2 text-sm text-slate-100 outline-none focus:border-ops/60 disabled:opacity-50"
          >
            {scenarios.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.id} — {sc.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            Modo de ejecución
          </p>
          <p className="mt-1.5 text-sm text-slate-300">
            <span className="font-display font-semibold text-slate-100">
              Comparativo triple
            </span>{" "}
            — los tres mecanismos se ejecutan secuencialmente sobre el mismo
            escenario para evaluar las cuatro variables dependientes.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            Motor
          </label>
          <button
            onClick={() => setUseRealLlm(!useRealLlm)}
            disabled={isRunning}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition disabled:opacity-50 ${
              useRealLlm
                ? "border-amber-400/60 bg-amber-400/10 text-amber-300"
                : "border-ink-700/60 bg-ink-800/60 text-slate-300"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                useRealLlm ? "bg-amber-400" : "bg-slate-500"
              }`}
            />
            {useRealLlm ? "LLM real" : "Simulado"}
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onRun}
            disabled={isRunning}
            className="rounded-lg bg-ops px-5 py-2 font-display text-sm font-semibold text-ink-950 transition hover:brightness-110 disabled:opacity-50"
          >
            {isRunning ? "Ejecutando 3 runs…" : "Ejecutar comparativa"}
          </button>
          <button
            onClick={onReset}
            disabled={state.status === "idle"}
            className="rounded-lg border border-ink-700/60 bg-ink-800/60 px-4 py-2 font-display text-sm text-slate-200 transition hover:border-ink-600 disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="border-t border-ink-700/60 px-5 py-2.5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-[11px] text-slate-500">
          <span>
            <span className="text-slate-600">status:</span>{" "}
            <span className="text-slate-200">{state.status}</span>
          </span>
          {state.sessionId && (
            <span>
              <span className="text-slate-600">session:</span>{" "}
              <span className="text-slate-300">
                {state.sessionId.slice(0, 8)}
              </span>
            </span>
          )}
          {state.backend && (
            <span>
              <span className="text-slate-600">backend:</span>{" "}
              <span className="text-slate-300">{state.backend}</span>
            </span>
          )}
          {state.activeRun && (
            <span>
              <span className="text-slate-600">activo:</span>{" "}
              <span className="text-amber-300">{state.activeRun}</span>
            </span>
          )}
          {state.errorMessage && (
            <span className="text-red-400">{state.errorMessage}</span>
          )}
        </div>
      </div>
    </div>
  );
}
