import "fake-indexeddb/auto";

const canvasContextStub = (canvas: HTMLCanvasElement): CanvasRenderingContext2D =>
  new Proxy({ filter: "none", canvas } as Record<string | symbol, unknown>, {
    get: (target, property) =>
      property in target ? target[property] : () => ({ width: 0, actualBoundingBoxAscent: 0 }),
    set: (target, property, value) => {
      target[property] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

// The Worker tests run in plain Node, which has no canvas to stub.
if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    return canvasContextStub(this);
  } as unknown as typeof HTMLCanvasElement.prototype.getContext;
}
