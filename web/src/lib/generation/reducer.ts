import type { GeneratedDeck, GenerationRequest } from "./types";

export type GenerationState =
  | { readonly status: "idle" }
  | { readonly status: "validation_error"; readonly message: string }
  | {
      readonly status: "running";
      readonly runId: number;
      readonly request: GenerationRequest;
      readonly activeStageIndex: number;
      readonly stageDetail: string;
    }
  | {
      readonly status: "ready";
      readonly runId: number;
      readonly request: GenerationRequest;
      readonly deck: GeneratedDeck;
    }
  | {
      readonly status: "cancelled";
      readonly runId: number;
      readonly request: GenerationRequest;
    }
  | {
      readonly status: "error";
      readonly runId: number;
      readonly request: GenerationRequest;
      readonly message: string;
    };

export type GenerationAction =
  | { readonly type: "VALIDATION_FAILED"; readonly message: string }
  | { readonly type: "CLEAR_ERROR" }
  | {
      readonly type: "START_RUN";
      readonly runId: number;
      readonly request: GenerationRequest;
    }
  | {
      readonly type: "STAGE_PROGRESS";
      readonly runId: number;
      readonly stageIndex: number;
      readonly detail: string;
    }
  | {
      readonly type: "RUN_SUCCEEDED";
      readonly runId: number;
      readonly deck: GeneratedDeck;
    }
  | { readonly type: "CANCEL_RUN"; readonly runId: number }
  | {
      readonly type: "RUN_FAILED";
      readonly runId: number;
      readonly message: string;
    }
  | { readonly type: "RESET" };

export const INITIAL_GENERATION_STATE: GenerationState = { status: "idle" };

export function generationReducer(
  state: GenerationState,
  action: GenerationAction
): GenerationState {
  switch (action.type) {
    case "VALIDATION_FAILED":
      return { status: "validation_error", message: action.message };

    case "CLEAR_ERROR":
      if (state.status === "validation_error" || state.status === "error") {
        return { status: "idle" };
      }
      return state;

    case "START_RUN":
      return {
        status: "running",
        runId: action.runId,
        request: action.request,
        activeStageIndex: 0,
        stageDetail: "Parsing audience, narrative goal, and key themes",
      };

    case "STAGE_PROGRESS":
      if (state.status !== "running" || state.runId !== action.runId) {
        return state;
      }
      return {
        ...state,
        activeStageIndex: action.stageIndex,
        stageDetail: action.detail,
      };

    case "RUN_SUCCEEDED":
      if (state.status !== "running" || state.runId !== action.runId) {
        return state;
      }
      return {
        status: "ready",
        runId: action.runId,
        request: state.request,
        deck: action.deck,
      };

    case "CANCEL_RUN":
      if (state.status !== "running" || state.runId !== action.runId) {
        return state;
      }
      return {
        status: "cancelled",
        runId: action.runId,
        request: state.request,
      };

    case "RUN_FAILED":
      if (
        (state.status !== "running" && state.status !== "cancelled") ||
        state.runId !== action.runId
      ) {
        return state;
      }
      return {
        status: "error",
        runId: action.runId,
        request: state.request,
        message: action.message,
      };

    case "RESET":
      return INITIAL_GENERATION_STATE;
  }
}
