import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <h1 className="text-2xl font-title text-slate-200 mb-3">
          Page not found
        </h1>
        <p className="text-slate-400 font-body mb-6">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          href="/"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-body transition-colors inline-block"
        >
          Back to Card Creator
        </Link>
      </div>
    </div>
  );
}
