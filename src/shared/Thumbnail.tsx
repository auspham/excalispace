import { useEffect, useRef } from "react";

export function Thumbnail({ blob }: { blob: Blob | null }) {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = imageRef.current;
    if (!image || !blob) return;
    const url = URL.createObjectURL(blob);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  if (!blob) return <span className="thumbnail-placeholder">Empty</span>;
  return <img ref={imageRef} alt="" className="thumbnail" />;
}
