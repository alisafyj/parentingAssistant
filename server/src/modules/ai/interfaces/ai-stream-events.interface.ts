import { EmergencyResponse } from './five-part-answer.interface';
import { AiMessageView } from './ai-message-view.interface';

/** SSE 事件名。 */
export type AiStreamEventName =
  | 'meta'
  | 'delta'
  | 'done'
  | 'emergency'
  | 'error';

export interface AiStreamMetaEvent {
  sessionId: string;
  userMessage: AiMessageView;
  contextExpired?: boolean;
}

export interface AiStreamDeltaEvent {
  displayText: string;
}

export interface AiStreamDoneEvent {
  sessionId: string;
  userMessage: AiMessageView;
  assistantMessage: AiMessageView;
  contextExpired?: boolean;
}

export interface AiStreamEmergencyEvent {
  sessionId: string;
  userMessage: AiMessageView;
  assistantMessage: AiMessageView;
  emergency: EmergencyResponse;
}

export interface AiStreamErrorEvent {
  message: string;
}

export type AiStreamEmitter = (
  event: AiStreamEventName,
  data:
    | AiStreamMetaEvent
    | AiStreamDeltaEvent
    | AiStreamDoneEvent
    | AiStreamEmergencyEvent
    | AiStreamErrorEvent,
) => void;
