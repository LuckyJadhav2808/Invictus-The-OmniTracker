"use client";

import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { idbQueryPersister, INVICTUS_QUERY_CACHE_BUSTER } from "@/lib/offline/idb-persister";
import { useState, useEffect } from "react";
import { Toaster } from "sonner";
import { AuthProvider } from "@/components/shared/AuthProvider";
import { initReminderScheduler } from "@/lib/utils/reminder-scheduler";
import { registerServiceWorker } from "@/lib/utils/notifications";
import { syncEngine } from "@/lib/offline/sync-manager";
import { OfflineStatusBanner } from "@/components/shared/OfflineStatusBanner";

import { useRouter } from "next/navigation";
import { initNativeNotificationBridge, isNativeApp } from "@/lib/native/native-notifications";
import {
  hydrateQueryCacheFromIndexedDB,
  attachQueryCachePersister,
} from "@/lib/offline/query-cache-persister";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { StrobiCompanion } from "@/components/mascot/StrobiCompanion";

// Suppress React 19 false-positive script warning during development
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  const originalError = console.error;
  console.error = (...args: any[]) => {
    if (typeof args[0] === "string" && args[0].includes("Encountered a script tag while rendering React component")) {
      return;
    }
    originalError(...args);
  };
}

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5, // 5 minutes
            retry: 1,
          },
        },
      })
  );

  useEffect(() => {
    // 1. Instant 0ms Cache Hydration from native IndexedDB
    hydrateQueryCacheFromIndexedDB(queryClient).catch(() => {});
    const detachPersister = attachQueryCachePersister(queryClient);

    // 2. Self-healing purge for stale service worker caches (e.g. invictus-static-v1.8.0)
    if (typeof window !== "undefined" && "caches" in window) {
      caches.keys().then((keys) => {
        keys.forEach((key) => {
          if (key.startsWith("invictus-static") && key !== "invictus-static-v1.8.3") {
            caches.delete(key).catch(() => {});
          }
        });
      }).catch(() => {});
    }

    initReminderScheduler();
    registerServiceWorker().catch(() => {});
    if (isNativeApp()) {
      initNativeNotificationBridge(router).catch(() => {});
      import("@capacitor/splash-screen")
        .then(({ SplashScreen }) => {
          SplashScreen.hide().catch(() => {});
        })
        .catch(() => {});
    }
    syncEngine.registerQueryInvalidator((types) => {
      if (types && types.length > 0) {
        for (const type of types) {
          if (type === "money") {
            queryClient.invalidateQueries({ queryKey: ["transactions"] });
            queryClient.invalidateQueries({ queryKey: ["categories"] });
            queryClient.invalidateQueries({ queryKey: ["budgetPreferences"] });
          } else if (type === "goals") {
            queryClient.invalidateQueries({ queryKey: ["habits"] });
            queryClient.invalidateQueries({ queryKey: ["habitLogs"] });
            queryClient.invalidateQueries({ queryKey: ["streaks"] });
            queryClient.invalidateQueries({ queryKey: ["streakFreeze"] });
          } else if (type === "study") {
            queryClient.invalidateQueries({ queryKey: ["studySessions"] });
            queryClient.invalidateQueries({ queryKey: ["subjects"] });
            queryClient.invalidateQueries({ queryKey: ["allTopics"] });
          } else if (type === "gym") {
            queryClient.invalidateQueries({ queryKey: ["gym"] });
            queryClient.invalidateQueries({ queryKey: ["workouts"] });
          } else {
            queryClient.invalidateQueries({ queryKey: [type] });
          }
        }
      } else {
        queryClient.invalidateQueries();
      }
    });

    return () => {
      detachPersister();
    };
  }, [queryClient, router]);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: idbQueryPersister,
        maxAge: 1000 * 60 * 60 * 24, // 24 hours offline durability
        buster: INVICTUS_QUERY_CACHE_BUSTER,
      }}
    >
      <AuthProvider>
        <NuqsAdapter>
          <OfflineStatusBanner />
          {children}
        </NuqsAdapter>
        <Toaster
          position="top-center"
          expand={true}
          visibleToasts={3}
          gap={10}
          offset={16}
          mobileOffset={{
            top: "calc(env(safe-area-inset-top, 0px) + 54px)",
            bottom: "calc(env(safe-area-inset-bottom, 0px) + 80px)",
            left: "12px",
            right: "12px",
          }}
          swipeDirections={["top", "left", "right", "bottom"]}
          closeButton={false}
          duration={3000}
          theme="light"
          icons={{
            success: (
              <StrobiCompanion
                size={26}
                state="celebrate"
                gear="gladiator"
                variant="minimal"
                interactive={false}
              />
            ),
            info: (
              <StrobiCompanion
                size={26}
                state="idle"
                gear="gladiator"
                variant="minimal"
                interactive={false}
              />
            ),
            warning: (
              <StrobiCompanion
                size={26}
                state="fire"
                gear="gladiator"
                variant="minimal"
                interactive={false}
              />
            ),
            error: (
              <StrobiCompanion
                size={26}
                state="sleep"
                gear="none"
                variant="minimal"
                interactive={false}
              />
            ),
          }}
          toastOptions={{
            duration: 3000,
            style: {
              fontFamily: "var(--font-sans)",
            },
          }}
        />
      </AuthProvider>
    </PersistQueryClientProvider>
  );
}
