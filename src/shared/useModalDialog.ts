import { useEffect, useRef } from "react";

/**
 * Keeps a native `<dialog>` in step with an `open` flag, and returns the ref to attach to it. The
 * native element provides Escape to close, focus trapping and the backdrop, so none of that is
 * rebuilt here.
 */
export function useModalDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return ref;
}
