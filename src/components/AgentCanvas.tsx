/**
 * AgentCanvas: split view central de los dos agentes.
 *
 * Compone tres columnas:
 *   [ Agente Operaciones ] [ Transfer Lane ] [ Agente RRHH ]
 *
 * En pantallas pequeñas se apila verticalmente.
 */
import { AgentId, type SessionState, type TransferMechanism } from "../types/protocol";
import { AgentPanel } from "./AgentPanel";
import { TransferLane } from "./TransferLane";

interface Props {
  state: SessionState;
  mechanism: TransferMechanism;
}

export function AgentCanvas({ state, mechanism }: Props) {
  return (
    <div className="grid h-full grid-cols-1 gap-4 lg:grid-cols-[1fr_240px_1fr]">
      <AgentPanel
        agentId={AgentId.OPERATIONS}
        displayName="Agente Operaciones"
        role="Asignación de equipos"
        messages={state.messages}
        status={state.agentStatus[AgentId.OPERATIONS]}
      />

      <TransferLane handoffs={state.handoffs} mechanism={mechanism} />

      <AgentPanel
        agentId={AgentId.HR}
        displayName="Agente RRHH"
        role="Gestión de talento"
        messages={state.messages}
        status={state.agentStatus[AgentId.HR]}
      />
    </div>
  );
}
