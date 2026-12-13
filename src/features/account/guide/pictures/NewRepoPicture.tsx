import { PictureFrame } from "./PictureFrame";

export function NewRepoPicture() {
  return (
    <PictureFrame label="A new repository form with Private selected">
      <text className="pic-muted" x="14" y="20">
        Repository name
      </text>
      <rect className="pic-field" x="14" y="26" width="172" height="22" rx="6" />
      <text x="22" y="41">
        excalispace-drawings
      </text>
      <circle className="pic-field" cx="20" cy="69" r="5.5" />
      <text className="pic-muted" x="32" y="73">
        Public
      </text>
      <circle className="pic-radio-on" cx="20" cy="90" r="4" />
      <text className="pic-strong" x="32" y="94">
        Private
      </text>
    </PictureFrame>
  );
}
