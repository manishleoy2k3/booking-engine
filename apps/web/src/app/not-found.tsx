import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50 text-slate-900">
      <div className="text-center space-y-3">
        <h1 className="text-2xl font-semibold">Page Not Found</h1>
        <p className="text-sm text-slate-600">The requested page could not be found.</p>
        <Link href="/" className="inline-block text-sm font-medium text-slate-900 underline">
          Return Home
        </Link>
      </div>
    </main>
  );
}
