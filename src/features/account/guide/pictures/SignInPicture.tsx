import { PictureFrame } from "./PictureFrame";

export function SignInPicture() {
  return (
    <PictureFrame label="A Sign in with GitHub button">
      <circle className="pic-field" cx="100" cy="32" r="13" />
      <circle className="pic-person" cx="100" cy="28" r="4" />
      <path className="pic-person" d="M92 40c1-9 15-9 16 0z" />
      <rect className="pic-button" x="38" y="62" width="124" height="28" rx="8" />
      <text className="pic-button-text" x="100" y="80" textAnchor="middle">
        Sign in with GitHub
      </text>
    </PictureFrame>
  );
}
