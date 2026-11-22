import { useEffect, useState } from "react";

/**
 * True while there has been recent activity, and false once `idleMs` pass without any. Mouse, pointer
 * and key activity all count. Key presses are listened for in the capture phase, because the
 * presentation handles them there and stops them propagating.
 */
export function useIdleVisibility(idleMs: number): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let timer = setTimeout(() => setVisible(false), idleMs);
    const wake = () => {
      setVisible(true);
      clearTimeout(timer);
      timer = setTimeout(() => setVisible(false), idleMs);
    };
    window.addEventListener("mousemove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake, { capture: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake, { capture: true });
    };
  }, [idleMs]);

  return visible;
}
