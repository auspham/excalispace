import { z } from "zod";
import { parseJson } from "../../shared/json";
/**
 * The few fields of a stored element that history code reads. Stored scenes are read as plain
 * JSON here rather than through Excalidraw, so history stays independent of the editor library.
 * Anything unreadable counts as absent.
 */
const sceneSchema = z.object({
  elements: z
    .array(
      z.object({
        type: z.string().optional().catch(undefined),
        isDeleted: z.boolean().optional().catch(undefined),
        fileId: z.string().nullish().catch(undefined),
      }),
    )
    .catch([]),
});

type SceneElementLike = z.infer<typeof sceneSchema>["elements"][number];

/** Elements of a stored scene, or an empty list if it cannot be parsed. */
const sceneElements = (scene: string): SceneElementLike[] =>
  sceneSchema.safeParse(parseJson(scene)).data?.elements ?? [];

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
