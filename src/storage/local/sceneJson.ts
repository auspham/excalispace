/**
 * The few fields of a stored element that history code reads. Stored scenes are read as plain
 * JSON here rather than through Excalidraw, so history stays independent of the editor library.
 */
interface SceneElementLike {
  type?: string;
  isDeleted?: boolean;
  fileId?: string | null;
}

/** Elements of a stored scene, or an empty list if it cannot be parsed. */
const sceneElements = (scene: string): SceneElementLike[] => {
  try {
    const parsed = JSON.parse(scene) as { elements?: SceneElementLike[] };
    return Array.isArray(parsed.elements) ? parsed.elements : [];
  } catch {
    return [];
  }
};

/** Number of elements in a stored scene that have not been deleted. */
export const countLiveElements = (scene: string): number =>
  sceneElements(scene).filter((element) => !element.isDeleted).length;

/** Ids of the image files a stored scene still uses. */
export const referencedInScene = (scene: string): Set<string> =>
  new Set(
    sceneElements(scene)
      .filter((element) => element.type === "image" && !element.isDeleted && element.fileId)
      .map((element) => element.fileId as string),
  );
