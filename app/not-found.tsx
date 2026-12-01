import Link from "next/link";
export default function Missing() {
  return (
    <div className="wrap page empty">
      <h1>Page unavailable</h1>
      <Link className="btn" href="/shop">
        Browse the collection
      </Link>
    </div>
  );
}
