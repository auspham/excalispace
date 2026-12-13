import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { pathTo } from "../../domain/folderTree";

/** Home and the folders above the current one, each a link. The current folder is the page title. */
export function FolderBreadcrumbs({
  folders,
  folderId,
}: {
  folders: readonly FolderMeta[];
  folderId: FolderId;
}) {
  const ancestors = pathTo(folders, folderId).slice(0, -1);

  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <Link to="/">Home</Link>
      {ancestors.map((ancestor) => (
        <span key={ancestor.id} className="crumb-part">
          <ChevronRight size={13} />
          <Link to={`/f/${ancestor.id}`}>{ancestor.name}</Link>
        </span>
      ))}
    </nav>
  );
}
