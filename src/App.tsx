import { Route, Routes } from "react-router";
import { EditorPage } from "./features/editor/EditorPage";
import { LibraryPage } from "./features/library/LibraryPage";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LibraryPage />} />
      <Route path="/d/:drawingId" element={<EditorPage />} />
      <Route path="*" element={<LibraryPage />} />
    </Routes>
  );
}
