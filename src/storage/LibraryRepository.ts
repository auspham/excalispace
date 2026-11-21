import type { DrawingRepository } from "./DrawingRepository";
import type { FolderRepository } from "./FolderRepository";
import type { HistoryRepository } from "./HistoryRepository";

export interface LibraryRepository extends DrawingRepository, FolderRepository, HistoryRepository {}
