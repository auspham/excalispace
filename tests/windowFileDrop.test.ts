import { act, createElement } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWindowFileDrop } from "../src/features/import/useWindowFileDrop";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Probe({ enabled, onDrop }: { enabled: boolean; onDrop: (files: File[]) => void }) {
  useWindowFileDrop(enabled, onDrop);
  return createElement("div", { id: "inner" });
}

let root: Root;
let host: HTMLElement;

const fileDrop = (target: EventTarget, files: File[] = [new File(["x"], "a.excalidraw")]) => {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { types: ["Files"], files } });
  target.dispatchEvent(event);
  return event;
};

beforeEach(() => {
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const mount = (enabled: boolean, onDrop: (files: File[]) => void) =>
  act(() => root.render(createElement(Probe, { enabled, onDrop })));

describe("useWindowFileDrop", () => {
  it("hands over the files dropped on the page, once", () => {
    const onDrop = vi.fn();
    mount(true, onDrop);
    fileDrop(document.body);
    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(onDrop.mock.calls[0]?.[0]).toHaveLength(1);
  });

  it("leaves a drop alone when something else already took it, so a file is never imported twice", () => {
    const onDrop = vi.fn();
    mount(true, onDrop);
    document.querySelector("#inner")?.addEventListener("drop", (event) => event.preventDefault());
    fileDrop(document.querySelector("#inner") as Element);
    expect(onDrop).not.toHaveBeenCalled();
  });

  it("does nothing while it is switched off, so the editor can take dropped files itself", () => {
    const onDrop = vi.fn();
    mount(false, onDrop);
    fileDrop(document.body);
    expect(onDrop).not.toHaveBeenCalled();
  });

  it("ignores drags of things that are not files", () => {
    const onDrop = vi.fn();
    mount(true, onDrop);
    const event = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", { value: { types: ["text/plain"], files: [] } });
    document.body.dispatchEvent(event);
    expect(onDrop).not.toHaveBeenCalled();
  });
});
