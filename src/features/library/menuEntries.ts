import {
  Copy,
  FilePlus2,
  FolderInput,
  FolderPlus,
  Pencil,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";
import type { DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { descendantIds, flattenFolders } from "../../domain/folderTree";
import type { MenuEntry } from "../../shared/Menu";

/** The library data and actions the menus call. */
type LibraryActions = ReturnType<typeof import("./LibraryContext").useLibrary>;

/**
 * The choices for Move to: the library root and every folder, indented by depth. The current
 * location is disabled, and `exclude` removes folders that would be invalid targets, such as a
 * folder's own subtree.
 */
const moveTargets = (
  folders: readonly FolderMeta[],
  currentFolderId: FolderId | null,
  exclude: ReadonlySet<FolderId>,
  onMove: (folderId: FolderId | null) => void,
): MenuEntry[] => [
  {
    kind: "item",
    label: "Library root",
    onSelect: () => onMove(null),
    disabled: currentFolderId === null,
  },
  ...flattenFolders(folders, exclude).map(({ folder, depth }): MenuEntry => ({
    kind: "item",
    label: folder.name,
    indent: depth + 1,
    disabled: folder.id === currentFolderId,
    onSelect: () => onMove(folder.id),
  })),
];

/** Menu for a drawing. Delete here moves it to Recently deleted, it does not destroy it. */
export const drawingMenuEntries = (
  meta: DrawingMeta,
  library: LibraryActions,
  onRename: () => void,
): MenuEntry[] => [
  {
    kind: "item",
    label: meta.favorite ? "Remove from favorites" : "Add to favorites",
    icon: meta.favorite ? StarOff : Star,
    onSelect: () => void library.toggleFavorite(meta),
  },
  { kind: "separator" },
  { kind: "item", label: "Rename", icon: Pencil, onSelect: onRename },
  {
    kind: "item",
    label: "Duplicate",
    icon: Copy,
    onSelect: () => void library.duplicateDrawing(meta.id),
  },
  {
    kind: "submenu",
    label: "Move to",
    icon: FolderInput,
    entries: moveTargets(
      library.folders,
      meta.folderId,
      new Set(),
      (folderId) => void library.moveDrawing(meta.id, folderId),
    ),
  },
  { kind: "separator" },
  {
    kind: "item",
    label: "Move to trash",
    icon: Trash2,
    danger: true,
    onSelect: () => void library.trashDrawing(meta),
  },
];

const newInsideEntries = (
  folder: FolderMeta,
  library: LibraryActions,
  onCreatedSubfolder: (created: FolderMeta) => void,
): MenuEntry[] => [
  {
    kind: "item",
    label: "New drawing here",
    icon: FilePlus2,
    onSelect: () => void library.createDrawing(folder.id),
  },
  {
    kind: "item",
    label: "New subfolder",
    icon: FolderPlus,
    onSelect: () =>
      void library
        .createFolder(folder.id)
        .then((created) => created && onCreatedSubfolder(created)),
  },
];

const moveFolderEntry = (folder: FolderMeta, library: LibraryActions): MenuEntry => ({
  kind: "submenu",
  label: "Move to",
  icon: FolderInput,
  entries: moveTargets(
    library.folders,
    folder.parentId,
    descendantIds(library.folders, folder.id),
    (parentId) => void library.moveFolder(folder.id, parentId),
  ),
});

/** Menu for a folder. `onCreatedSubfolder` lets the caller start renaming the folder it just made. */
export const folderMenuEntries = (
  folder: FolderMeta,
  library: LibraryActions,
  onRename: () => void,
  onCreatedSubfolder: (created: FolderMeta) => void,
): MenuEntry[] => [
  ...newInsideEntries(folder, library, onCreatedSubfolder),
  { kind: "separator" },
  { kind: "item", label: "Rename", icon: Pencil, onSelect: onRename },
  moveFolderEntry(folder, library),
  { kind: "separator" },
  {
    kind: "item",
    label: "Delete folder",
    icon: Trash2,
    danger: true,
    onSelect: () => void library.deleteFolder(folder),
  },
];
