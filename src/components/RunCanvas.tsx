/**
 * RunCanvas — visualización compacta de UN run (un mecanismo).
 *
 * Muestra:
 *   [Etiqueta del mecanismo]
 *   [Operaciones | Transfer | RRHH]   (split view)
 *   [Indicadores de estado del run]
 *
 * Tres de estos componentes se apilan en la pantalla principal,
 * uno por mecanismo, mostrando los tres flujos en paralelo.
 */
import {
  AgentId,
  MECHANISM_LABEL,
  type RunState,
  TransferMechanism,
} from "../types/protocol";
import { AgentPanel } from "./AgentPanel";
import { TransferLane } from "./TransferLane";

interface Props {
  run: RunState;
  isActive: boolean;
}

const MECH_ACCENT: Record<TransferMechanism, { text: string; bg: string; border: string }> = {
  [TransferMechanism.PLAIN_TEXT]: {
    text: "text-slate-300",
    bg: "bg-slate-500/10",
    border: "border-slate-400/40",
  },
  [TransferMechanism.STRUCTURED_SUMMARY]: {
    text: "text-emerald-300",
    bg: "bg-emerald-500/10",
    border: "border-emerald-400/40",
  },
  [TransferMechanism.CHAIN_OF_THOUGHT]: {
    text: "text-amber-300",
    bg: "bg-amber-500/10",
    border: "border-amber-400/40",
  },
};

export function RunCanvas({ run, isActive }: Props) {
  const a = MECH_ACCENT[run.mechanism];

  const statusLabel =
    run.status === "pending"
      ? "En espera"
      : run.status === "running"
      ? "Ejecutando"
      : "Completado";

  const statusDot =
    run.status === "pending"
      ? "bg-slate-500"
      : run.status === "running"
      ? "bg-amber-400 animate-pulse"
      : "bg-emerald-400";

  return (
    <div
      className={`panel ${
        isActive ? "ring-1 ring-amber-400/30" : ""
      } transition-all`}
    >
      {/* Header del run */}
      <div
        className={`flex items-center justify-between border-b border-ink-700/60 px-5 py-3 ${a.bg}`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`rounded-full border ${a.border} px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] ${a.text}`}
          >
            {MECHANISM_LABEL[run.mechanism]}
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
            mecanismo bajo prueba
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${statusDot}`} />
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Split view: Ops | Lane | HR */}
      <div className="grid grid-cols-1 gap-3 p-3 lg:grid-cols-[1fr_180px_1fr]">
        <AgentPanel
          agentId={AgentId.OPERATIONS}
          displayName="Operaciones"
          role="Asignación"
          messages={run.messages}
          status={run.agentStatus[AgentId.OPERATIONS]}
        />
        <TransferLane handoffs={run.handoffs} mechanism={run.mechanism} />
        <AgentPanel
          agentId={AgentId.HR}
          displayName="RRHH"
          role="Talento"
          messages={run.messages}
          status={run.agentStatus[AgentId.HR]}
        />
      </div>
    </div>
  );
}
