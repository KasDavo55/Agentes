/**
 * AgentPanel: una columna del split view.
 *
 * Muestra:
 *   - Encabezado con nombre del agente y badge de estado.
 *   - Lista de mensajes (sólo los del agente correspondiente) con
 *     animación de "streaming" mientras llegan tokens.
 *   - Indicador "Pensando..." cuando el status del agente lo amerita.
 */
import { AgentId, AgentStatus, type ChatMessage } from "../types/protocol";

interface Props {
  agentId: AgentId;
  displayName: string;
  role: string;
  messages: ChatMessage[];
  status: AgentStatus;
}

const ACCENT: Record<AgentId, { ring: string; glow: string; dot: string; text: string }> = {
  [AgentId.OPERATIONS]: {
    ring: "ring-ops/40",
    glow: "shadow-[0_0_60px_-15px_rgba(34,211,238,0.55)]",
    dot: "bg-ops",
    text: "text-ops",
  },
  [AgentId.HR]: {
    ring: "ring-hr/40",
    glow: "shadow-[0_0_60px_-15px_rgba(167,139,250,0.55)]",
    dot: "bg-hr",
    text: "text-hr",
  },
};

const STATUS_LABEL: Record<AgentStatus, string> = {
  [AgentStatus.IDLE]: "En espera",
  [AgentStatus.THINKING]: "Pensando…",
  [AgentStatus.STREAMING]: "Respondiendo",
  [AgentStatus.DONE]: "Listo",
  [AgentStatus.ERROR]: "Error",
};

export function AgentPanel({ agentId, displayName, role, messages, status }: Props) {
  const a = ACCENT[agentId];
  const ownMessages = messages.filter((m) => m.agent === agentId);
  const isBusy =
    status === AgentStatus.THINKING || status === AgentStatus.STREAMING;

  return (
    <div className={`panel flex h-72 flex-col ${a.glow}`}>
      {/* Header */}
      <div
        className={`flex items-center justify-between border-b border-ink-700/60 px-4 py-2.5 ring-1 ${a.ring} rounded-t-2xl`}
      >
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className={`h-2.5 w-2.5 rounded-full ${a.dot}`} />
            {isBusy && (
              <div
                className={`absolute inset-0 h-2.5 w-2.5 rounded-full ${a.dot} animate-ping opacity-75`}
              />
            )}
          </div>
          <div>
            <h2 className="font-display text-base font-semibold tracking-tight text-slate-100">
              {displayName}
            </h2>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              {role}
            </p>
          </div>
        </div>
        <StatusBadge status={status} accent={a.text} />
      </div>

      {/* Body */}
      <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {ownMessages.length === 0 && !isBusy && (
          <div className="flex h-full items-center justify-center">
            <p className="font-mono text-xs uppercase tracking-widest text-slate-600">
              Sin actividad aún
            </p>
          </div>
        )}

        {ownMessages.map((m) => (
          <MessageBubble key={m.id} message={m} agentId={agentId} />
        ))}

        {status === AgentStatus.THINKING && (
          <ThinkingIndicator agentId={agentId} />
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SUBCOMPONENTES
// ---------------------------------------------------------------------------

function StatusBadge({ status, accent }: { status: AgentStatus; accent: string }) {
  const dotPulse =
    status === AgentStatus.THINKING || status === AgentStatus.STREAMING
      ? "animate-pulse-slow"
      : "";
  return (
    <div className="flex items-center gap-2 rounded-full border border-ink-700/60 bg-ink-800/60 px-3 py-1">
      <span className={`h-1.5 w-1.5 rounded-full ${accent.replace("text-", "bg-")} ${dotPulse}`} />
      <span className={`font-mono text-[10px] uppercase tracking-[0.2em] ${accent}`}>
        {STATUS_LABEL[status]}
      </span>
    </div>
  );
}

function MessageBubble({ message, agentId }: { message: ChatMessage; agentId: AgentId }) {
  const a = ACCENT[agentId];
  const isStreaming = message.status === "streaming";
  return (
    <div className="animate-fade-up">
      <div
        className={`rounded-2xl border border-ink-700/60 bg-ink-800/40 px-4 py-3 ring-1 ${a.ring}`}
      >
        <pre
          className={`whitespace-pre-wrap font-sans text-[13.5px] leading-relaxed text-slate-200 ${
            isStreaming ? "streaming-cursor" : ""
          }`}
        >
          {message.content}
        </pre>
      </div>
      <div className="mt-1.5 flex items-center gap-2 px-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-slate-600">
          {new Date(message.timestamp).toLocaleTimeString("es-PE", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </span>
        {isStreaming && (
          <span className={`font-mono text-[10px] uppercase tracking-widest ${a.text}`}>
            ⎯ streaming
          </span>
        )}
      </div>
    </div>
  );
}

function ThinkingIndicator({ agentId }: { agentId: AgentId }) {
  const a = ACCENT[agentId];
  return (
    <div className="animate-fade-up flex items-center gap-2">
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full ${a.dot} animate-pulse-slow`}
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] uppercase tracking-widest text-slate-500">
        Procesando contexto
      </span>
    </div>
  );
}
