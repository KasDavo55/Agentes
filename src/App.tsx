/**
 * App: pantalla principal del prototipo.
 *
 * Layout:
 *   ┌─────────────────────── HEADER + ControlBar ────────────────────────┐
 *   ├────────────────────────────────────────────────────────────────────┤
 *   │ RunCanvas — Texto plano                                            │
 *   │ RunCanvas — Resumen estructurado                                   │
 *   │ RunCanvas — Cadena de razonamiento                                 │
 *   ├────────────────────────────────────────────────────────────────────┤
 *   │ ComparativePanel — tabla con las 4 variables dependientes          │
 *   └────────────────────────────────────────────────────────────────────┘
 */
import { useEffect, useState } from "react";
import { ComparativePanel } from "./components/ComparativePanel";
import { ControlBar } from "./components/ControlBar";
import { RunCanvas } from "./components/RunCanvas";
import { useAgentSession } from "./hooks/useAgentSession";
import { api } from "./lib/api";
import { type Scenario, MECHANISM_ORDER } from "./types/protocol";

export default function App() {
  const { state, start, reset } = useAgentSession();

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [scenarioId, setScenarioId] = useState<string>("SC-001");
  const [useRealLlm, setUseRealLlm] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    api
      .scenarios()
      .then((s) => {
        setScenarios(s);
        if (s.length > 0) setScenarioId(s[0].id);
      })
      .catch((err) => setLoadError(String(err)));
  }, []);

  const handleRun = () => {
    reset();
    setTimeout(() => {
      start({
        scenario_id: scenarioId,
        use_real_llm: useRealLlm,
      });
    }, 50);
  };

  const currentScenario = scenarios.find((s) => s.id === scenarioId);

  return (
    <div className="grid-bg min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-4 px-6 py-6">
        {/* Encabezado */}
        <header className="flex flex-col gap-1.5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-slate-500">
              Tesis · Prototipo experimental
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-50">
              Multi-Agent <span className="text-ops">Context Transfer</span>{" "}
              <span className="text-hr">Lab</span>
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-slate-400">
              Ejecución comparativa de los tres mecanismos de transferencia de
              contexto sobre el mismo escenario. Las cuatro variables
              dependientes se calculan al final de cada corrida.
            </p>
          </div>
          {currentScenario && (
            <div className="rounded-lg border border-ink-700/60 bg-ink-800/40 px-4 py-2 lg:max-w-md">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
                {currentScenario.id} · dificultad{" "}
                {currentScenario.expected_difficulty}
              </div>
              <div className="mt-0.5 font-display text-sm font-semibold text-slate-100">
                {currentScenario.title}
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                {currentScenario.description}
              </p>
            </div>
          )}
        </header>

        {loadError && (
          <div className="panel border-red-500/40 bg-red-950/30 px-5 py-3 text-sm text-red-300">
            No se pudo cargar la lista de escenarios: {loadError}. Verifica que
            el backend esté corriendo en :8000.
          </div>
        )}

        {/* Panel de control */}
        <ControlBar
          scenarios={scenarios}
          scenarioId={scenarioId}
          setScenarioId={setScenarioId}
          useRealLlm={useRealLlm}
          setUseRealLlm={setUseRealLlm}
          state={state}
          onRun={handleRun}
          onReset={reset}
        />

        {/* Tres runs apilados */}
        <section className="space-y-4">
          {MECHANISM_ORDER.map((mech) => (
            <RunCanvas
              key={mech}
              run={state.runs[mech]}
              isActive={state.activeRun === mech}
            />
          ))}
        </section>

        {/* Panel comparativo central — el corazón del análisis */}
        <ComparativePanel
          comparativeReport={state.comparativeReport}
          runs={state.runs}
        />

        <footer className="pt-4 text-center font-mono text-[10px] uppercase tracking-[0.22em] text-slate-600">
          Mecanismos de transferencia de contexto entre agentes de IA
          especializados — variables dependientes 8.3.2
        </footer>
      </div>
    </div>
  );
}
