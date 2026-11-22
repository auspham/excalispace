import type { CSSProperties, HTMLAttributes, MouseEvent } from "react";
import { MoreButton } from "../../shared/MoreButton";

interface TreeRowProps extends HTMLAttributes<HTMLDivElement> {
  depth: number;
}

/** One row of the tree. The nesting depth reaches CSS as a variable, which turns it into indentation. */
export function TreeRow({ depth, children, ...rest }: TreeRowProps) {
  const style = { "--depth": depth } as CSSProperties;
  return (
    <div style={style} {...rest}>
      {children}
    </div>
  );
}

/** The more button at the end of a row, which opens the item's menu. */
export function RowMoreButton({
  name,
  onOpen,
}: {
  name: string;
  onOpen: (event: MouseEvent<HTMLElement>) => void;
}) {
  return (
    <MoreButton label={`Actions for ${name}`} className="tree-more" size={15} onOpen={onOpen} />
  );
}
