/**
 * TransferLane: la pieza visual central que muestra QUÉ se transfiere
 * entre los dos agentes y CON QUÉ MECANISMO.
 *
 * Es deliberadamente prominente: es el objeto de estudio de la tesis.
 *
 *   Operations  ───[mechanism]──▶  HR
 *               ◀───[structured]──
 */
import { useEffect, useState } from "react";
import {
  AgentId,
  type HandoffLog,
  TransferMechanism,
} from "../types/protocol";

interface Props {
  handoffs: HandoffLog[];
  mechanism: TransferMechanism;
}

const MECH_COLOR: Record<TransferMechanism, string> = {
  [TransferMechanism.PLAIN_TEXT]: "text-slate-300",
  [TransferMechanism.STRUCTURED_SUMMARY]: "text-emerald-300",
  [TransferMechanism.CHAIN_OF_THOUGHT]: "text-amber-300",
};

export function TransferLane({ handoffs, mechanism }: Props) {
  const lastHandoff = handoffs[handoffs.length - 1];
  const direction = lastHandoff
    ? lastHandoff.fromAgent === AgentId.OPERATIONS
      ? "left-to-right"
      : "right-to-left"
    : null;

  // Pulso visual cuando llega un handoff nuevo.
  const [pulseKey, setPulseKey] = useState(0);
  useEffect(() => {
    setPulseKey((k) => k + 1);
  }, [handoffs.length]);

  return (
    <div className="panel flex h-72 flex-col">
      <div className="border-b border-ink-700/60 px-3 py-2">
        <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-slate-500">
          Transfer Lane
        </p>
        <h3 className="mt-0.5 font-display text-xs font-semibold tracking-tight text-slate-100">
          Flujo Ops ⇄ RRHH
        </h3>
      </div>

      <div className="flex flex-1 flex-col items-center justify-between px-2 py-3">
        {/* Línea + flechas animadas */}
        <div className="relative flex h-40 w-full items-center justify-center">
          <svg
            key={pulseKey}
            viewBox="0 0 80 200"
            className="h-full w-16"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="lane-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <line
              x1="40" y1="10" x2="40" y2="190"
              stroke="url(#lane-grad)"
              strokeWidth="2"
              strokeOpacity="0.35"
            />
            {direction && (
              <line
                x1="40"
                y1={direction === "left-to-right" ? "10" : "190"}
                x2="40"
                y2={direction === "left-to-right" ? "190" : "10"}
                stroke="url(#lane-grad)"
                strokeWidth="3"
                strokeDasharray="6 6"
                className="animate-flow"
              />
            )}
            <circle cx="40" cy="10" r="4" fill="#22d3ee" />
            <circle cx="40" cy="190" r="4" fill="#a78bfa" />
          </svg>
        </div>

        <div className="w-full space-y-1 text-center">
          <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-slate-500">
            Handoffs
          </div>
          <div className={`font-display text-2xl font-bold ${MECH_COLOR[mechanism]}`}>
            {handoffs.length}
          </div>
        </div>
      </div>
    </div>
  );
}
