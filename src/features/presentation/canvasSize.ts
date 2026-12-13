/**
 * Keeps a canvas's drawing buffer matched to its displayed size and the screen's pixel ratio, so
 * it stays sharp on high density displays. `stop` ends the tracking.
 */
export function trackCanvasSize(canvas: HTMLCanvasElement) {
  let ratio = 1;
  const resize = () => {
    ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return { ratio: () => ratio, stop: () => observer.disconnect() };
}
