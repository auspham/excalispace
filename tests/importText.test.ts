import { describe, expect, it } from "vitest";
import { droppedFiles, isFileDrag } from "../src/features/import/fileDrag";
import {
  detectTextKind,
  mermaidDrawingName,
  stripCodeFence,
} from "../src/features/import/textKind";

describe("detectTextKind", () => {
  it("says empty for nothing or only spaces", () => {
    expect(detectTextKind("")).toBe("empty");
    expect(detectTextKind("  \n ")).toBe("empty");
  });

  it("takes JSON objects for Excalidraw drawings or backups, and anything else for Mermaid", () => {
    expect(detectTextKind('{"type":"excalidraw","elements":[]}')).toBe("excalidraw");
    expect(detectTextKind("graph TD\n A-->B")).toBe("mermaid");
    expect(detectTextKind("42")).toBe("mermaid");
  });

  it("looks inside a Markdown code fence, as in a pasted chat answer", () => {
    expect(detectTextKind("```mermaid\ngraph LR\n A-->B\n```")).toBe("mermaid");
    expect(detectTextKind('```json\n{"elements":[]}\n```')).toBe("excalidraw");
  });
});

describe("stripCodeFence", () => {
  it("removes the fence and its language tag, and leaves other text alone", () => {
    expect(stripCodeFence("```mermaid\ngraph TD\n A-->B\n```")).toBe("graph TD\n A-->B");
    expect(stripCodeFence("  graph TD  ")).toBe("graph TD");
  });
});

describe("mermaidDrawingName", () => {
  it("names a drawing after the kind of diagram", () => {
    expect(mermaidDrawingName("graph TD\n A-->B")).toBe("Flowchart");
    expect(mermaidDrawingName("flowchart LR\n A-->B")).toBe("Flowchart");
    expect(mermaidDrawingName("sequenceDiagram\n A->>B: hi")).toBe("Sequence diagram");
    expect(mermaidDrawingName("erDiagram\n A ||--o{ B : has")).toBe("ER diagram");
  });

  it("skips comments before the first line, and falls back for unknown kinds", () => {
    expect(mermaidDrawingName("%% a note\nclassDiagram\n A <|-- B")).toBe("Class diagram");
    expect(mermaidDrawingName("somethingNew\n x")).toBe("Mermaid diagram");
  });
});

describe("file drags", () => {
  it("tells files from the computer apart from things dragged inside the page", () => {
    expect(isFileDrag(["Files"])).toBe(true);
    expect(isFileDrag(["text/plain", "Files"])).toBe(true);
    expect(isFileDrag(["text/plain"])).toBe(false);
    expect(isFileDrag(undefined)).toBe(false);
  });

  it("lists the dropped files in order, and none for an empty drop", () => {
    const a = new File(["a"], "a.excalidraw");
    const b = new File(["b"], "b.excalidraw");
    expect(droppedFiles({ files: [a, b] } as unknown as DataTransfer)).toEqual([a, b]);
    expect(droppedFiles(null)).toEqual([]);
  });
});
