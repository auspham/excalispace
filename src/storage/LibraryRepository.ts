import type { DrawingRepository } from "./DrawingRepository";
import type { FolderRepository } from "./FolderRepository";

export interface LibraryRepository extends DrawingRepository, FolderRepository {}
