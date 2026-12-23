"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import Link from "next/link";

export default function AppRouteErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App route error captured:", error);
  }, [error]);

  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center p-5 text-center">
      <div className="bg-white rounded-[28px] p-7 sm:p-8 max-w-md w-full flex flex-col items-center text-center space-y-5 shadow-[0_6px_24px_rgba(23,21,19,0.06)]">
        <div className="size-14 rounded-full bg-[var(--pastel-coral)] flex items-center justify-center text-[#1B1917]">
          <AlertTriangle className="size-6 stroke-[2.2]" />
        </div>

        <div className="space-y-1.5">
          <h2 className="font-heading text-[32px] leading-none text-[#1B1917]">
            Something went off course
          </h2>
          <p className="text-[14px] text-[#57524C] leading-relaxed">
            We hit an unexpected glitch loading this screen. Your saved data is safe.
          </p>
        </div>

        {error.message && (
          <div className="w-full p-3.5 bg-[#FAF7F2] rounded-[16px] text-left overflow-x-auto">
            <p className="text-[12px] font-mono text-[#57524C] break-words line-clamp-3">
              {error.message}
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:flex-1 h-12 px-5 rounded-full bg-[#1B1917] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
          >
            <RefreshCw className="size-4" />
            <span>Try Again</span>
          </button>

          <Link
            href="/today"
            className="w-full sm:flex-1 h-12 px-5 rounded-full bg-[#F2EEE8] text-[#1B1917] text-[14px] font-semibold inline-flex items-center justify-center gap-2"
          >
            <Home className="size-4" />
            <span>Back to Today</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
