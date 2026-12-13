import { PictureFrame } from "./PictureFrame";

export function InstallPicture() {
  return (
    <PictureFrame label="Only select repositories chosen, with one repository listed">
      <circle className="pic-field" cx="20" cy="22" r="5.5" />
      <text className="pic-muted" x="32" y="26">
        All repositories
      </text>
      <circle className="pic-radio-on" cx="20" cy="46" r="4" />
      <text className="pic-strong" x="32" y="50">
        Only select repositories
      </text>
      <rect className="pic-selected" x="32" y="66" width="154" height="28" rx="7" />
      <text x="42" y="84">
        excalispace-drawings
      </text>
    </PictureFrame>
  );
}
