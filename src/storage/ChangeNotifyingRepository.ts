import type { DrawingContent, DrawingId, DrawingMeta } from "../domain/drawing";
import type { DrawingRepository } from "./DrawingRepository";

type Listener = () => void;

export interface ObservableDrawingRepository extends DrawingRepository {
  subscribe(listener: Listener): () => void;
}

export class ChangeNotifyingRepository implements ObservableDrawingRepository {
  private readonly listeners = new Set<Listener>();

  constructor(private readonly inner: DrawingRepository) {}

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  list(): Promise<DrawingMeta[]> {
    return this.inner.list();
  }

  get(id: DrawingId): Promise<DrawingContent | null> {
    return this.inner.get(id);
  }

  getMeta(id: DrawingId): Promise<DrawingMeta | null> {
    return this.inner.getMeta(id);
  }

  create(name?: string, content?: DrawingContent): Promise<DrawingMeta> {
    return this.notify(this.inner.create(name, content));
  }

  saveContent(id: DrawingId, content: DrawingContent, thumbnail?: Blob): Promise<DrawingMeta> {
    return this.notify(this.inner.saveContent(id, content, thumbnail));
  }

  rename(id: DrawingId, name: string): Promise<DrawingMeta> {
    return this.notify(this.inner.rename(id, name));
  }

  duplicate(id: DrawingId): Promise<DrawingMeta> {
    return this.notify(this.inner.duplicate(id));
  }

  delete(id: DrawingId): Promise<void> {
    return this.notify(this.inner.delete(id));
  }

  private async notify<T>(operation: Promise<T>): Promise<T> {
    const result = await operation;
    for (const listener of this.listeners) listener();
    return result;
  }
}
