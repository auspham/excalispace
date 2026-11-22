import { LogOut } from "lucide-react";
import { useAccount } from "../AccountContext";

/** Signs out of GitHub. Drawings stay in this browser. */
export function SignOutButton() {
  const { signOut } = useAccount();
  return (
    <button type="button" className="button" onClick={() => void signOut()}>
      <LogOut size={15} strokeWidth={1.75} /> Sign out
    </button>
  );
}
