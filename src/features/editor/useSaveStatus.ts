import { useSyncExternalStore } from "react";
import type { SaveStatus } from "../../domain/drawing";
import type { SaveController } from "./SaveController";

export function useSaveStatus(controller: SaveController): SaveStatus {
  return useSyncExternalStore(controller.subscribe, controller.getStatus);
}
