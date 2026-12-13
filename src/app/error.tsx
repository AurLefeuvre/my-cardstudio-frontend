"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <h1 className="text-2xl font-title text-red-400 mb-3">
          Something went wrong
        </h1>
        <p className="text-slate-400 font-body mb-6">
          {error.message || "An unexpected error occurred."}
        </p>
        <button
          onClick={reset}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-body transition-colors cursor-pointer"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
