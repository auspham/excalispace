interface MockElement {
  id: string;
  type: string;
  version: number;
  isDeleted?: boolean;
  fileId?: string | null;
}

interface MockAppState {
  viewBackgroundColor?: string;
}

export const excalidrawMock = {
  serializeAsJSON: (elements: readonly MockElement[], appState: MockAppState): string =>
    JSON.stringify({
      elements: elements.filter((element) => !element.isDeleted),
      appState: { viewBackgroundColor: appState.viewBackgroundColor },
    }),
  restore: (data: { elements?: MockElement[]; appState?: MockAppState } | null) => ({
    elements: data?.elements ?? [],
    appState: data?.appState ?? {},
    files: {},
  }),
  getSceneVersion: (elements: readonly MockElement[]): number =>
    elements.reduce((sum, element) => sum + element.version, 0),
};
