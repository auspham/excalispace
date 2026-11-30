import { FONT_FAMILY } from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  ExcalidrawTextElement,
} from "@excalidraw/excalidraw/element/types";

const FAMILY_NAMES = new Map<number, string>(
  Object.entries(FONT_FAMILY).map(([name, id]) => [id, name]),
);

const unquoted = (family: string): string => family.replace(/"/g, "");

/**
 * Whether Excalidraw has registered its font faces with the browser. It registers them all at once
 * when it first loads the scene's fonts. Before that, a font cannot be loaded or measured.
 */
export function excalidrawFontsRegistered(): boolean {
  return [...document.fonts].some((face) => unquoted(face.family) === "Excalifont");
}

/**
 * Loads one text element's font and says whether its own family is now loaded. Excalidraw draws
 * CJK characters with Xiaolai, so that is loaded alongside. A family with no registered face, such
 * as one Excalidraw has not set up yet, comes back without it.
 */
async function loadFamily(element: ExcalidrawTextElement): Promise<boolean> {
  const name = FAMILY_NAMES.get(element.fontFamily);
  if (!name) return false;
  const font = `${element.fontSize}px "${name}", Xiaolai`;
  const faces = await document.fonts.load(font, element.text).catch(() => []);
  return faces.some((face) => unquoted(face.family) === name);
}

/** Loads the fonts of the given text elements and returns the font families that are ready to measure. */
export async function loadTextFonts(elements: readonly ExcalidrawElement[]): Promise<Set<number>> {
  const texts = elements.filter(
    (element): element is ExcalidrawTextElement => element.type === "text" && !element.isDeleted,
  );
  const loaded = new Set<number>();
  await Promise.all(
    texts.map(async (element) => {
      if (await loadFamily(element)) loaded.add(element.fontFamily);
    }),
  );
  return loaded;
}
