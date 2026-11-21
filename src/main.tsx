import "@excalidraw/excalidraw/index.css";
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif";
import "@fontsource/instrument-serif/400-italic.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { LibraryProvider } from "./features/library/LibraryContext";
import { ShellProvider } from "./shell/ShellContext";
import { AppearanceProvider } from "./shared/appearance";
import { ChangeNotifyingRepository } from "./storage/ChangeNotifyingRepository";
import { LocalDrawingRepository } from "./storage/local/LocalDrawingRepository";
import { openManagerDb } from "./storage/local/db";
import { RepositoryProvider } from "./storage/RepositoryContext";
import "./styles/index.css";

const repository = new ChangeNotifyingRepository(new LocalDrawingRepository(await openManagerDb()));

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <AppearanceProvider>
      <RepositoryProvider repository={repository}>
        <BrowserRouter>
          <LibraryProvider repository={repository}>
            <ShellProvider>
              <App />
            </ShellProvider>
          </LibraryProvider>
        </BrowserRouter>
      </RepositoryProvider>
    </AppearanceProvider>
  </StrictMode>,
);
