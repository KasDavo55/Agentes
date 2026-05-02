/**
 * Hook personalizado: gestión de sesión multiagente vía WebSocket.
 *
 * Encapsula:
 *   - Conexión / desconexión del WebSocket.
 *   - Reducer que consume eventos tipados y actualiza el estado de UI.
 *   - API mínima: `start(request)` y `reset()`.
 */
import { useCallback, useEffect, useReducer, useRef } from "react";
import {
  AgentId,
  AgentStatus,
  EventType,
  type ChatMessage,
  type HandoffLog,
  type ServerEvent,
  type SessionRequest,
  type SessionState,
} from "../types/protocol";

const WS_URL =
  typeof window !== "undefined"
    ? `ws://${window.location.host.replace(/:\d+$/, ":8000")}/ws/session`
    : "ws://localhost:8000/ws/session";

// Si Vite está corriendo en :5173, el proxy redirige /ws al backend.
// Por seguridad, intentamos primero la URL relativa.
const RELATIVE_WS_URL =
  typeof window !== "undefined"
    ? `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws/session`
    : WS_URL;

// ---------------------------------------------------------------------------
// REDUCER
// ---------------------------------------------------------------------------

const initialState: SessionState = {
  status: "idle",
  sessionId: null,
  backend: null,
  agentStatus: {
    [AgentId.OPERATIONS]: AgentStatus.IDLE,
    [AgentId.HR]: AgentStatus.IDLE,
  },
  messages: [],
  handoffs: [],
  finalRecommendation: null,
  selectedEmployees: [],
  metrics: null,
  errorMessage: null,
};

type Action =
  | { kind: "RESET" }
  | { kind: "START" }
  | { kind: "EVENT"; event: ServerEvent }
  | { kind: "WS_ERROR"; message: string }
  | { kind: "WS_CLOSED" };

function reducer(state: SessionState, action: Action): SessionState {
  switch (action.kind) {
    case "RESET":
      return initialState;

    case "START":
      return { ...initialState, status: "running" };

    case "WS_ERROR":
      return { ...state, status: "error", errorMessage: action.message };

    case "WS_CLOSED":
      // Si la sesión terminó normalmente con session_end, no rebajamos a error.
      return state.status === "running"
        ? { ...state, status: "done" }
        : state;

    case "EVENT":
      return applyEvent(state, action.event);
  }
}

function applyEvent(state: SessionState, event: ServerEvent): SessionState {
  switch (event.type) {
    case EventType.SESSION_START:
      return {
        ...state,
        sessionId: event.session_id,
        backend: event.backend,
      };

    case EventType.AGENT_STATUS:
      return {
        ...state,
        agentStatus: {
          ...state.agentStatus,
          [event.agent]: event.status,
        },
      };

    case EventType.AGENT_TOKEN: {
      // Buscamos el último mensaje del agente; si no existe o está cerrado,
      // creamos uno nuevo.
      const last = state.messages[state.messages.length - 1];
      if (
        last &&
        last.id === event.message_id &&
        last.status === "streaming"
      ) {
        const updated: ChatMessage = {
          ...last,
          content: last.content + event.token,
        };
        return {
          ...state,
          messages: [...state.messages.slice(0, -1), updated],
        };
      }
      const fresh: ChatMessage = {
        id: event.message_id,
        agent: event.agent,
        content: event.token,
        status: "streaming",
        timestamp: event.timestamp,
      };
      return { ...state, messages: [...state.messages, fresh] };
    }

    case EventType.AGENT_MESSAGE: {
      const idx = state.messages.findIndex((m) => m.id === event.message_id);
      if (idx === -1) {
        return {
          ...state,
          messages: [
            ...state.messages,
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
      const updated = [...state.messages];
      updated[idx] = { ...updated[idx], content: event.content, status: "done" };
      return { ...state, messages: updated };
    }

    case EventType.HANDOFF: {
      const log: HandoffLog = {
        id: `handoff-${state.handoffs.length}`,
        fromAgent: event.from_agent,
        toAgent: event.to_agent,
        mechanism: event.mechanism,
        payload: event.payload,
        meta: event.payload_meta,
        timestamp: event.timestamp,
      };
      return { ...state, handoffs: [...state.handoffs, log] };
    }

    case EventType.FINAL_RECOMMENDATION:
      return {
        ...state,
        finalRecommendation: event.content,
        selectedEmployees: event.selected_employees,
      };

    case EventType.METRICS:
      return { ...state, metrics: event };

    case EventType.SESSION_END:
      return { ...state, status: "done" };

    case EventType.ERROR:
      return {
        ...state,
        status: "error",
        errorMessage: `${event.code}: ${event.message}`,
      };
  }
}

// ---------------------------------------------------------------------------
// HOOK
// ---------------------------------------------------------------------------

export function useAgentSession() {
  const [state, dispatch] = useReducer(reducer, initialState);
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

    // Preferimos la URL relativa (funciona con el proxy de Vite); si falla,
    // intentaremos absoluta.
    let ws: WebSocket;
    try {
      ws = new WebSocket(RELATIVE_WS_URL);
    } catch {
      ws = new WebSocket(WS_URL);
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

  // Cleanup al desmontar.
  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  return { state, start, reset };
}
