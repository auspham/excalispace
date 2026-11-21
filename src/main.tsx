import "@excalidraw/excalidraw/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { LocalDrawingRepository } from "./storage/local/LocalDrawingRepository";
import { openManagerDb } from "./storage/local/db";
import { RepositoryProvider } from "./storage/RepositoryContext";
import "./styles.css";

const repository = new LocalDrawingRepository(await openManagerDb());

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <RepositoryProvider repository={repository}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </RepositoryProvider>
  </StrictMode>,
);
