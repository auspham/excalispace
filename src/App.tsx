import { Navigate, Route, Routes } from "react-router";
import { EditorPage } from "./features/editor/EditorPage";
import { FolderPage } from "./features/folder/FolderPage";
import { HomePage } from "./features/home/HomePage";
import { TrashPage } from "./features/trash/TrashPage";
import { AppShell } from "./shell/AppShell";

/**
 * The routes: home, folder, trash and drawing, all inside the shared shell. Unknown paths go home.
 */
export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="trash" element={<TrashPage />} />
        <Route path="f/:folderId" element={<FolderPage />} />
        <Route path="d/:drawingId" element={<EditorPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
