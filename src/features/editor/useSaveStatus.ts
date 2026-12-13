import { useSyncExternalStore } from "react";
import type { SaveStatus } from "../../domain/drawing";
import type { SaveController } from "./SaveController";

/** Subscribes a component to the save controller's status. */
export function useSaveStatus(controller: SaveController): SaveStatus {
  return useSyncExternalStore(controller.subscribe, controller.getStatus);
}
