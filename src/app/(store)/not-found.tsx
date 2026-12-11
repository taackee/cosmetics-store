import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-28 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-4 text-5xl md:text-6xl">Ova stranica je nestala kao miris na vetru</h1>
      <p className="mt-4 text-cocoa-500">Stranica koju tražite ne postoji ili je premeštena.</p>
      <Link href="/" className="btn-primary mt-10">Nazad na početnu</Link>
    </div>
  );
}
