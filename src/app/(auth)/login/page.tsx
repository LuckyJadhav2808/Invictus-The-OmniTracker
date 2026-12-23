"use client";

import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { AuthScreen } from "@/components/auth/AuthScreen";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] w-full bg-[var(--pastel-lavender)] flex items-center justify-center">
          <Loader2 className="size-7 text-[#141210] animate-spin" />
        </div>
      }
    >
      <AuthScreen defaultMode="login" tone="lavender" />
    </Suspense>
  );
}
