import type { DrawingRepository } from "./DrawingRepository";
import type { FolderRepository } from "./FolderRepository";
import type { HistoryRepository } from "./HistoryRepository";

/**
 * Everything the UI needs from storage, as one interface. The UI depends only on this, so it does
 * not know where the data actually lives.
 */
export interface LibraryRepository extends DrawingRepository, FolderRepository, HistoryRepository {}
