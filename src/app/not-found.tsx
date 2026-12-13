import Link from "next/link";
export default function NotFound() {
  return (
    <main className="block">
      <h1>UniNav</h1>
      <p>Seite nicht gefunden · Page not found</p>
      <Link href="/">Campuskarte · Campus map</Link>
    </main>
  );
}
