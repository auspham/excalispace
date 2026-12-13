import { PictureFrame } from "./PictureFrame";

export function PickRepoPicture() {
  return (
    <PictureFrame label="A list of repositories with one picked">
      <rect className="pic-selected" x="14" y="12" width="172" height="28" rx="7" />
      <circle className="pic-radio-on" cx="28" cy="26" r="4" />
      <text className="pic-strong" x="40" y="30">
        excalispace-drawings
      </text>
      <rect className="pic-field" x="14" y="46" width="172" height="24" rx="7" />
      <rect className="pic-bar" x="40" y="55" width="70" height="6" rx="3" />
      <rect className="pic-button" x="14" y="80" width="64" height="20" rx="6" />
      <text className="pic-button-text" x="46" y="94" textAnchor="middle">
        Connect
      </text>
    </PictureFrame>
  );
}
