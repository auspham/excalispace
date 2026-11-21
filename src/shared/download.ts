const UNSAFE_CHARACTERS = new Set(["\\", "/", ":", "*", "?", '"', "<", ">", "|"]);

const isUnsafe = (character: string): boolean =>
  UNSAFE_CHARACTERS.has(character) || character.charCodeAt(0) < 32;

const replaceUnsafe = (name: string): string => {
  let result = "";
  let previousWasUnsafe = false;
  for (const character of name) {
    if (isUnsafe(character)) {
      if (!previousWasUnsafe) result += "-";
      previousWasUnsafe = true;
    } else {
      result += character;
      previousWasUnsafe = false;
    }
  }
  return result;
};

export const safeFilename = (name: string, fallback = "drawing"): string => {
  const cleaned = replaceUnsafe(name).replace(/\s+/g, " ").trim();
  const withoutDots = cleaned.replace(/^\.+/, "").replace(/\.+$/, "");
  return withoutDots.slice(0, 120) || fallback;
};

export const downloadBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
