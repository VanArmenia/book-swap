import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-md space-y-3 py-10 text-center">
      <h1 className="page-title">Page not found</h1>
      <p className="text-gray-600">The page you&apos;re looking for doesn&apos;t exist, or it&apos;s no longer available.</p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/books" className="btn">Browse books</Link>
        <Link href="/" className="btn-outline">Home</Link>
      </div>
    </div>
  );
}
