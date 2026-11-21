import { Navigate, Route, Routes } from "react-router";
import { EditorPage } from "./features/editor/EditorPage";
import { HomePage } from "./features/home/HomePage";
import { AppShell } from "./shell/AppShell";

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="d/:drawingId" element={<EditorPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
