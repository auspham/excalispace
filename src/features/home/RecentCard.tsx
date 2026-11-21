import { Link } from "react-router";
import type { DrawingMeta } from "../../domain/drawing";
import { Thumbnail } from "../../shared/Thumbnail";
import { formatRelativeTime } from "../../shared/time";

export function RecentCard({ meta }: { meta: DrawingMeta }) {
  return (
    <Link to={`/d/${meta.id}`} className="recent-card" title={meta.name}>
      <div className="recent-card-preview">
        <Thumbnail blob={meta.thumbnail} />
      </div>
      <div className="recent-card-footer">
        <span className="recent-card-name">{meta.name}</span>
        <span className="recent-card-time">{formatRelativeTime(meta.updatedAt)}</span>
      </div>
    </Link>
  );
}
