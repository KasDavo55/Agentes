/**
 * Tipos compartidos con el backend.
 *
 * Reflejan los esquemas Pydantic de `backend/app/schemas/messages.py`.
 * Si cambia uno, sincronizar el otro.
 */

// ---------------------------------------------------------------------------
// ENUMS
// ---------------------------------------------------------------------------

export const TransferMechanism = {
  PLAIN_TEXT: "plain_text",
  STRUCTURED_SUMMARY: "structured_summary",
  CHAIN_OF_THOUGHT: "chain_of_thought",
} as const;
export type TransferMechanism =
  (typeof TransferMechanism)[keyof typeof TransferMechanism];

export const MECHANISM_ORDER: TransferMechanism[] = [
  TransferMechanism.PLAIN_TEXT,
  TransferMechanism.STRUCTURED_SUMMARY,
  TransferMechanism.CHAIN_OF_THOUGHT,
];

export const MECHANISM_LABEL: Record<TransferMechanism, string> = {
  [TransferMechanism.PLAIN_TEXT]: "Texto plano",
  [TransferMechanism.STRUCTURED_SUMMARY]: "Resumen estructurado",
  [TransferMechanism.CHAIN_OF_THOUGHT]: "Cadena de razonamiento",
};

export const AgentId = {
  OPERATIONS: "ops",
  HR: "hr",
} as const;
export type AgentId = (typeof AgentId)[keyof typeof AgentId];

export const AgentStatus = {
  IDLE: "idle",
  THINKING: "thinking",
  STREAMING: "streaming",
  DONE: "done",
  ERROR: "error",
} as const;
export type AgentStatus = (typeof AgentStatus)[keyof typeof AgentStatus];

export const EventType = {
  SESSION_START: "session_start",
  AGENT_STATUS: "agent_status",
  AGENT_TOKEN: "agent_token",
  AGENT_MESSAGE: "agent_message",
  HANDOFF: "handoff",
  FINAL_RECOMMENDATION: "final_recommendation",
  METRICS: "metrics",
  EVALUATION: "evaluation",
  RUN_START: "run_start",
  RUN_END: "run_end",
  COMPARATIVE_REPORT: "comparative_report",
  SESSION_END: "session_end",
  ERROR: "error",
} as const;
export type EventType = (typeof EventType)[keyof typeof EventType];

// ---------------------------------------------------------------------------
// REQUEST
// ---------------------------------------------------------------------------

export interface SessionRequest {
  scenario_id: string;
  use_real_llm: boolean;
}

// ---------------------------------------------------------------------------
// EVENTOS
// ---------------------------------------------------------------------------

interface BaseEvent {
  type: EventType;
  timestamp: string;
}

export interface SessionStartEvent extends BaseEvent {
  type: typeof EventType.SESSION_START;
  session_id: string;
  scenario_id: string;
  mechanism: TransferMechanism;
  backend: "simulated" | "anthropic" | "gemini" | "mixed";
}

export interface AgentStatusEvent extends BaseEvent {
  type: typeof EventType.AGENT_STATUS;
  agent: AgentId;
  status: AgentStatus;
  note: string | null;
}

export interface AgentTokenEvent extends BaseEvent {
  type: typeof EventType.AGENT_TOKEN;
  agent: AgentId;
  token: string;
  message_id: string;
}

export interface AgentMessageEvent extends BaseEvent {
  type: typeof EventType.AGENT_MESSAGE;
  agent: AgentId;
  message_id: string;
  content: string;
}

export interface HandoffEvent extends BaseEvent {
  type: typeof EventType.HANDOFF;
  from_agent: AgentId;
  to_agent: AgentId;
  mechanism: TransferMechanism;
  payload: string;
  payload_meta: Record<string, unknown>;
}

export interface FinalRecommendationEvent extends BaseEvent {
  type: typeof EventType.FINAL_RECOMMENDATION;
  content: string;
  selected_employees: string[];
}

export interface MetricsEvent extends BaseEvent {
  type: typeof EventType.METRICS;
  total_tokens_in: number;
  total_tokens_out: number;
  handoff_tokens: number;
  elapsed_seconds: number;
  completeness_score: number | null;
  coherence_score: number | null;
  traceability_score: number | null;
}

export interface RunStartEvent extends BaseEvent {
  type: typeof EventType.RUN_START;
  run_index: number;
  mechanism: TransferMechanism;
}

export interface FactorCoverage {
  label: string;
  keywords: string[];
  matched_keywords: string[];
  covered: boolean;
}

export interface MechanismEvaluationDetails {
  completeness_score: number;
  factors_total: number;
  factors_covered: number;
  factors_detail: FactorCoverage[];
  coherence_score: number;
  coherence_breakdown: Record<string, number>;
  traceability_score: number;
  traceability_breakdown: Record<string, number>;
  total_tokens: number;
  tokens_breakdown: Record<string, number>;
}

export interface MechanismEvaluation {
  mechanism: TransferMechanism;
  completeness: number;
  coherence: number;
  traceability: number;
  efficiency_tokens: number;
  elapsed_seconds: number;
  selected_employees: string[];
  final_recommendation: string;
  details: MechanismEvaluationDetails;
}

export interface RunEndEvent extends BaseEvent {
  type: typeof EventType.RUN_END;
  run_index: number;
  mechanism: TransferMechanism;
  evaluation: MechanismEvaluation;
}

export interface ComparativeReportEvent extends BaseEvent {
  type: typeof EventType.COMPARATIVE_REPORT;
  scenario_id: string;
  backend: string;
  runs: MechanismEvaluation[];
  winner_per_metric: Record<string, TransferMechanism>;
}

export interface SessionEndEvent extends BaseEvent {
  type: typeof EventType.SESSION_END;
  session_id: string;
}

export interface ErrorEvent extends BaseEvent {
  type: typeof EventType.ERROR;
  code: string;
  message: string;
}

export type ServerEvent =
  | SessionStartEvent
  | AgentStatusEvent
  | AgentTokenEvent
  | AgentMessageEvent
  | HandoffEvent
  | FinalRecommendationEvent
  | MetricsEvent
  | RunStartEvent
  | RunEndEvent
  | ComparativeReportEvent
  | SessionEndEvent
  | ErrorEvent;

// ---------------------------------------------------------------------------
// MODELOS DE DOMINIO (REST)
// ---------------------------------------------------------------------------

export interface Scenario {
  id: string;
  title: string;
  description: string;
  project_id: string;
  operations_brief: string;
  expected_difficulty: "easy" | "medium" | "hard";
  expected_factors?: [string, string[]][];
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  seniority: string;
  skills: string[];
  languages: string[];
  available_hours_week: number;
  hourly_rate_usd: number;
  location: string;
  current_projects: string[];
}

// ---------------------------------------------------------------------------
// ESTADO DE UI
// ---------------------------------------------------------------------------

export interface ChatMessage {
  id: string;
  agent: AgentId;
  content: string;
  status: "streaming" | "done";
  timestamp: string;
}

export interface HandoffLog {
  id: string;
  fromAgent: AgentId;
  toAgent: AgentId;
  mechanism: TransferMechanism;
  payload: string;
  meta: Record<string, unknown>;
  timestamp: string;
}

/**
 * Estado por cada uno de los 3 runs de la sesión comparativa.
 */
export interface RunState {
  mechanism: TransferMechanism;
  status: "pending" | "running" | "done";
  agentStatus: Record<AgentId, AgentStatus>;
  messages: ChatMessage[];
  handoffs: HandoffLog[];
  finalRecommendation: string | null;
  selectedEmployees: string[];
  evaluation: MechanismEvaluation | null;
}

export interface SessionState {
  status: "idle" | "running" | "done" | "error";
  sessionId: string | null;
  backend: string | null;
  runs: Record<TransferMechanism, RunState>;
  activeRun: TransferMechanism | null;     // Cuál se está ejecutando ahora.
  comparativeReport: ComparativeReportEvent | null;
  errorMessage: string | null;
}
