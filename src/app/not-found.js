import Link from "next/link";
import { AppFrame } from "./components";

export default function NotFound() {
  return (
    <AppFrame>
      <div className="screen not-found">
        <h1>We could not find that page</h1>
        <p>Try returning to your book recommendations.</p>
        <Link className="btn" href="/for-you">
          Go to For you
        </Link>
      </div>
    </AppFrame>
  );
}
