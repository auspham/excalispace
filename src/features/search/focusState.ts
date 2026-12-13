import { z } from "zod";

/**
 * The router state a search result passes to the editor: which element to scroll to and select.
 * It arrives through browser history, so the editor parses it rather than trusting it.
 */
export const focusStateSchema = z.object({ focusElementId: z.string() });
export type FocusState = z.infer<typeof focusStateSchema>;
