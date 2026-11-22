import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { FolderMeta } from "../../domain/folder";

/** Home, then the folders the drawing sits in, then the drawing's own name as the page heading. */
export function EditorBreadcrumbs({ trail, name }: { trail: readonly FolderMeta[]; name: string }) {
  return (
    <nav className="crumbs editor-crumbs" aria-label="Location">
      <Link to="/">Home</Link>
      {trail.map((folder) => (
        <span key={folder.id} className="crumb-part">
          <ChevronRight size={13} />
          <Link to={`/f/${folder.id}`}>{folder.name}</Link>
        </span>
      ))}
      <span className="crumb-part">
        <ChevronRight size={13} />
        <h1 className="editor-title" title={name}>
          {name}
        </h1>
      </span>
    </nav>
  );
}
