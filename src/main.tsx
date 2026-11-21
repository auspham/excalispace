import "@excalidraw/excalidraw/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { DrawingsProvider } from "./features/drawings/DrawingsContext";
import { ShellProvider } from "./shell/ShellContext";
import { ThemeProvider } from "./shared/useTheme";
import { ChangeNotifyingRepository } from "./storage/ChangeNotifyingRepository";
import { LocalDrawingRepository } from "./storage/local/LocalDrawingRepository";
import { openManagerDb } from "./storage/local/db";
import { RepositoryProvider } from "./storage/RepositoryContext";
import "./styles.css";

const repository = new ChangeNotifyingRepository(new LocalDrawingRepository(await openManagerDb()));

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <ThemeProvider>
      <RepositoryProvider repository={repository}>
        <BrowserRouter>
          <DrawingsProvider repository={repository}>
            <ShellProvider>
              <App />
            </ShellProvider>
          </DrawingsProvider>
        </BrowserRouter>
      </RepositoryProvider>
    </ThemeProvider>
  </StrictMode>,
);
