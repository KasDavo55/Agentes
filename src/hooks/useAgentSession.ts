/**
 * Hook personalizado: gestión de sesión multiagente vía WebSocket.
 *
 * Diferencia clave con la versión anterior: cada evento se enruta al
 * RUN correspondiente (texto plano / estructurado / chain of thought)
 * mediante un campo `activeRun` que se actualiza con cada `run_start`.
 */
import { useCallback, useEffect, useReducer, useRef } from "react";
import {
  AgentId,
  AgentStatus,
  EventType,
  MECHANISM_ORDER,
  TransferMechanism,
  type ChatMessage,
  type HandoffLog,
  type RunState,
  type ServerEvent,
  type SessionRequest,
  type SessionState,
} from "../types/protocol";

const RELATIVE_WS_URL =
  typeof window !== "undefined"
    ? `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${
        window.location.host
      }/ws/session`
    : "ws://localhost:8000/ws/session";

const ABSOLUTE_WS_URL =
  typeof window !== "undefined"
    ? `ws://${window.location.host.replace(/:\d+$/, ":8000")}/ws/session`
    : "ws://localhost:8000/ws/session";

// ---------------------------------------------------------------------------
// REDUCER
// ---------------------------------------------------------------------------

function emptyRun(mechanism: TransferMechanism): RunState {
  return {
    mechanism,
    status: "pending",
    agentStatus: {
      [AgentId.OPERATIONS]: AgentStatus.IDLE,
      [AgentId.HR]: AgentStatus.IDLE,
    },
    messages: [],
    handoffs: [],
    finalRecommendation: null,
    selectedEmployees: [],
    evaluation: null,
  };
}

function initialState(): SessionState {
  const runs = MECHANISM_ORDER.reduce(
    (acc, m) => {
      acc[m] = emptyRun(m);
      return acc;
    },
    {} as Record<TransferMechanism, RunState>
  );
  return {
    status: "idle",
    sessionId: null,
    backend: null,
    runs,
    activeRun: null,
    comparativeReport: null,
    errorMessage: null,
  };
}

type Action =
  | { kind: "RESET" }
  | { kind: "START" }
  | { kind: "EVENT"; event: ServerEvent }
  | { kind: "WS_ERROR"; message: string }
  | { kind: "WS_CLOSED" };

function reducer(state: SessionState, action: Action): SessionState {
  switch (action.kind) {
    case "RESET":
      return initialState();

    case "START":
      return { ...initialState(), status: "running" };

    case "WS_ERROR":
      return { ...state, status: "error", errorMessage: action.message };

    case "WS_CLOSED":
      return state.status === "running"
        ? { ...state, status: "done" }
        : state;

    case "EVENT":
      return applyEvent(state, action.event);
  }
}

function applyEvent(state: SessionState, event: ServerEvent): SessionState {
  // Dispatch global (no per-run)
  switch (event.type) {
    case EventType.SESSION_START:
      return {
        ...state,
        sessionId: event.session_id,
        backend: event.backend,
      };

    case EventType.RUN_START: {
      const next = { ...state.runs };
      next[event.mechanism] = {
        ...next[event.mechanism],
        status: "running",
      };
      return { ...state, runs: next, activeRun: event.mechanism };
    }

    case EventType.RUN_END: {
      const next = { ...state.runs };
      next[event.mechanism] = {
        ...next[event.mechanism],
        status: "done",
        evaluation: event.evaluation,
      };
      return { ...state, runs: next };
    }

    case EventType.COMPARATIVE_REPORT:
      return { ...state, comparativeReport: event };

    case EventType.SESSION_END:
      return { ...state, status: "done", activeRun: null };

    case EventType.ERROR:
      return {
        ...state,
        status: "error",
        errorMessage: `${event.code}: ${event.message}`,
      };
  }

  // Dispatch per-run (necesita activeRun válido)
  if (!state.activeRun) return state;
  const target = state.activeRun;
  const run = state.runs[target];
  const updatedRun = updateRun(run, event);
  if (updatedRun === run) return state;
  return {
    ...state,
    runs: { ...state.runs, [target]: updatedRun },
  };
}

function updateRun(run: RunState, event: ServerEvent): RunState {
  switch (event.type) {
    case EventType.AGENT_STATUS:
      return {
        ...run,
        agentStatus: { ...run.agentStatus, [event.agent]: event.status },
      };

    case EventType.AGENT_TOKEN: {
      const last = run.messages[run.messages.length - 1];
      if (last && last.id === event.message_id && last.status === "streaming") {
        const updated: ChatMessage = {
          ...last,
          content: last.content + event.token,
        };
        return {
          ...run,
          messages: [...run.messages.slice(0, -1), updated],
        };
      }
      const fresh: ChatMessage = {
        id: event.message_id,
        agent: event.agent,
        content: event.token,
        status: "streaming",
        timestamp: event.timestamp,
      };
      return { ...run, messages: [...run.messages, fresh] };
    }

    case EventType.AGENT_MESSAGE: {
      const idx = run.messages.findIndex((m) => m.id === event.message_id);
      if (idx === -1) {
        return {
          ...run,
          messages: [
            ...run.messages,
            {
              id: event.message_id,
              agent: event.agent,
              content: event.content,
              status: "done",
              timestamp: event.timestamp,
            },
          ],
        };
      }
      const updated = [...run.messages];
      updated[idx] = { ...updated[idx], content: event.content, status: "done" };
      return { ...run, messages: updated };
    }

    case EventType.HANDOFF: {
      const log: HandoffLog = {
        id: `${run.mechanism}-handoff-${run.handoffs.length}`,
        fromAgent: event.from_agent,
        toAgent: event.to_agent,
        mechanism: event.mechanism,
        payload: event.payload,
        meta: event.payload_meta,
        timestamp: event.timestamp,
      };
      return { ...run, handoffs: [...run.handoffs, log] };
    }

    case EventType.FINAL_RECOMMENDATION:
      return {
        ...run,
        finalRecommendation: event.content,
        selectedEmployees: event.selected_employees,
      };

    default:
      return run;
  }
}

// ---------------------------------------------------------------------------
// HOOK
// ---------------------------------------------------------------------------

export function useAgentSession() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const wsRef = useRef<WebSocket | null>(null);

  const reset = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    dispatch({ kind: "RESET" });
  }, []);

  const start = useCallback((request: SessionRequest) => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    dispatch({ kind: "START" });

    let ws: WebSocket;
    try {
      ws = new WebSocket(RELATIVE_WS_URL);
    } catch {
      ws = new WebSocket(ABSOLUTE_WS_URL);
    }
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify(request));
    };

    ws.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data) as ServerEvent;
        dispatch({ kind: "EVENT", event });
      } catch (err) {
        console.error("Mensaje WS inválido", err, e.data);
      }
    };

    ws.onerror = () => {
      dispatch({
        kind: "WS_ERROR",
        message: "No se pudo conectar al backend en :8000.",
      });
    };

    ws.onclose = () => {
      dispatch({ kind: "WS_CLOSED" });
    };
  }, []);

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  return { state, start, reset };
}
