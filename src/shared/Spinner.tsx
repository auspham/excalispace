import { LoaderCircle } from "lucide-react";

/** A small turning circle for something loading. It is decoration: the words next to it say what is happening. */
export function Spinner({ size = 14 }: { size?: number }) {
  return <LoaderCircle className="spinner" size={size} strokeWidth={2} aria-hidden="true" />;
}
