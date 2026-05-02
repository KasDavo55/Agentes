/**
 * HandoffLog: log central auditable de las transferencias de contexto.
 *
 * Permite al usuario INSPECCIONAR QUÉ se transfirió en cada handoff.
 * Esta vista es esencial para la evaluación de trazabilidad
 * (objetivo específico 3).
 */
import { useState } from "react";
import {
  AgentId,
  type HandoffLog as HandoffLogT,
  TransferMechanism,
} from "../types/protocol";

interface Props {
  handoffs: HandoffLogT[];
}

const AGENT_LABEL: Record<AgentId, string> = {
  [AgentId.OPERATIONS]: "Operaciones",
  [AgentId.HR]: "RRHH",
};

const MECH_LABEL: Record<TransferMechanism, string> = {
  [TransferMechanism.PLAIN_TEXT]: "plain_text",
  [TransferMechanism.STRUCTURED_SUMMARY]: "structured_summary",
  [TransferMechanism.CHAIN_OF_THOUGHT]: "chain_of_thought",
};

export function HandoffLogPanel({ handoffs }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="panel">
      <div className="flex items-center justify-between border-b border-ink-700/60 px-5 py-3.5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            Context Handoff Log
          </p>
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Inspección de transferencias
          </h3>
        </div>
        <span className="font-mono text-[11px] text-slate-500">
          {handoffs.length} eventos
        </span>
      </div>

      {handoffs.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-slate-600">
            Aún no se han realizado transferencias
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-ink-700/40">
          {handoffs.map((h, i) => {
            const isOpen = openId === h.id;
            return (
              <li key={h.id} className="px-5 py-3">
                <button
                  className="flex w-full items-center justify-between gap-3 text-left"
                  onClick={() => setOpenId(isOpen ? null : h.id)}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-slate-600">
                      #{String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="font-mono text-xs text-slate-300">
                      {AGENT_LABEL[h.fromAgent]}
                      <span className="px-1.5 text-slate-600">→</span>
                      {AGENT_LABEL[h.toAgent]}
                    </span>
                    <span className="rounded-full border border-ink-700/60 bg-ink-800/60 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                      {MECH_LABEL[h.mechanism]}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] uppercase text-slate-500">
                    {isOpen ? "Cerrar ▴" : "Inspeccionar ▾"}
                  </span>
                </button>

                {isOpen && (
                  <div className="animate-fade-up mt-3 rounded-lg border border-ink-700/60 bg-ink-950/60 p-3">
                    <pre className="scrollbar-thin max-h-72 overflow-auto whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed text-slate-300">
                      {h.payload}
                    </pre>
                    {Object.keys(h.meta ?? {}).length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {Object.entries(h.meta).map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded-full border border-ink-700/60 bg-ink-800/60 px-2 py-0.5 font-mono text-[10px] text-slate-400"
                          >
                            {k}: <span className="text-slate-200">{String(v)}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
