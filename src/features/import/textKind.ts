/** What pasted text looks like: nothing, an Excalidraw drawing or library backup (JSON), or Mermaid code. */
export type TextKind = "empty" | "excalidraw" | "mermaid";

const FENCE = /^```[a-z]*\s*\n([\s\S]*?)\n?```\s*$/i;

/** The text without a surrounding Markdown code fence, which is how chat answers wrap diagrams. */
export const stripCodeFence = (text: string): string => {
  const trimmed = text.trim();
  return FENCE.exec(trimmed)?.[1]?.trim() ?? trimmed;
};

/** Tells JSON, which is a drawing or a backup, from anything else, which is taken to be Mermaid. */
export function detectTextKind(text: string): TextKind {
  const body = stripCodeFence(text);
  if (body === "") return "empty";
  try {
    const parsed: unknown = JSON.parse(body);
    return typeof parsed === "object" && parsed !== null ? "excalidraw" : "mermaid";
  } catch {
    return "mermaid";
  }
}

const NAMES: readonly (readonly [RegExp, string])[] = [
  [/^(graph|flowchart)\b/, "Flowchart"],
  [/^sequenceDiagram\b/, "Sequence diagram"],
  [/^classDiagram\b/, "Class diagram"],
  [/^erDiagram\b/, "ER diagram"],
  [/^stateDiagram/, "State diagram"],
  [/^gantt\b/, "Gantt chart"],
  [/^pie\b/, "Pie chart"],
  [/^journey\b/, "User journey"],
  [/^mindmap\b/, "Mind map"],
  [/^timeline\b/, "Timeline"],
];

/** A name for a drawing made from Mermaid code, from the kind of diagram it is. */
export const mermaidDrawingName = (text: string): string => {
  const firstLine = stripCodeFence(text)
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line !== "" && !line.startsWith("%%"));
  return NAMES.find(([pattern]) => pattern.test(firstLine ?? ""))?.[1] ?? "Mermaid diagram";
};
