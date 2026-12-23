"use client";

import React, { useState } from "react";
import {
  Mail,
  Copy,
  Check,
  ExternalLink,
  Code2,
  Heart,
  ShieldCheck,
  GraduationCap,
  Terminal,
} from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { APP_VERSION_CONFIG } from "@/config/version";

export interface DeveloperInfoCardProps {
  className?: string;
}

export const DeveloperInfoCard: React.FC<DeveloperInfoCardProps> = ({
  className = "",
}) => {
  const [copied, setCopied] = useState(false);

  const developer = {
    name: "Lucky Jadhav",
    role: "Founder & Architect",
    email: "luckymanojjadhav@gmail.com",
    githubUrl: "https://github.com/LuckyJadhav2808",
    repoUrl: "https://github.com/LuckyJadhav2808/Invictus-The-OmniTracker",
    version: APP_VERSION_CONFIG.version,
    buildNumber: APP_VERSION_CONFIG.buildNumber,
  };

  const handleCopyEmail = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(developer.email);
        setCopied(true);
        strobiToast.today(`Copied ${developer.email}`);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      strobiToast.today(`Email: ${developer.email}`);
    }
  };

  const handleCopyVersionDump = async () => {
    try {
      const res = await fetch("/api/version/dump");
      let dumpObj: Record<string, unknown>;
      if (res.ok) {
        dumpObj = (await res.json()) as Record<string, unknown>;
      } else {
        dumpObj = {
          application: "Invictus Life OS",
          version: developer.version,
          buildNumber: developer.buildNumber,
          timestamp: new Date().toISOString(),
        };
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(JSON.stringify(dumpObj, null, 2));
        strobiToast.today(`Copied v${String(dumpObj.version)} telemetry`, {
          description: `Build ${String(dumpObj.buildNumber)} · ${String(
            dumpObj.channel || "stable"
          )}`,
        });
      } else {
        strobiToast.today(`Version: v${String(dumpObj.version)}`);
      }
    } catch {
      strobiToast.error("Failed to copy version dump");
    }
  };

  return (
    <div
      data-testid="developer-info-card"
      className={`w-full bg-white dark:bg-[#1B1A18] rounded-[24px] p-5 sm:p-6 space-y-4 ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="size-12 rounded-[16px] bg-[var(--pastel-gold)] flex items-center justify-center text-[#141210] font-heading text-[22px] shrink-0">
            LJ
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-semibold text-[16px] text-[#1B1917] dark:text-[#F4EFE6]">
                {developer.name}
              </h4>
              <span className="bg-[#FAF7F2] dark:bg-[#262422] text-[#57524C] dark:text-[#B3ACA2] text-[10.5px] font-mono font-medium px-2.5 py-0.5 rounded-full">
                {developer.role}
              </span>
            </div>
            <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] mt-0.5">
              Built with care for calm, daily execution.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <span className="bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-mono text-[11px] font-medium px-3 py-1 rounded-full inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-[#2F855A] dark:text-[#8AD4A0]" />
            v{developer.version} ({developer.buildNumber})
          </span>
          <button
            type="button"
            onClick={handleCopyVersionDump}
            className="bg-[#FAF7F2] dark:bg-[#262422] hover:bg-[#EFECE6] dark:hover:bg-white/10 text-[#1B1917] dark:text-[#F4EFE6] font-mono text-[11px] font-medium px-3 py-1 rounded-full cursor-pointer transition-colors inline-flex items-center gap-1.5"
            title="Copy version telemetry JSON"
          >
            <Terminal className="size-3" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Philosophy Note */}
      <div className="bg-[#FAF7F2] dark:bg-[#262422] rounded-[18px] p-3.5 flex items-start gap-2.5">
        <Heart className="size-4 text-[#D9534F] fill-[#D9534F] shrink-0 mt-0.5" />
        <p className="text-[12.5px] text-[#57524C] dark:text-[#B3ACA2] leading-relaxed">
          &ldquo;Invictus unites habits, tasks, workouts, and personal money into one calm offline-first space — zero bloat, zero trackers.&rdquo;
        </p>
      </div>

      {/* Education */}
      <div className="bg-[#FAF7F2] dark:bg-[#262422] rounded-[18px] p-3.5 flex items-center gap-3">
        <div className="size-10 rounded-[12px] bg-[var(--pastel-sky)] flex items-center justify-center shrink-0 text-[#141210]">
          <GraduationCap className="size-5" />
        </div>
        <div className="min-w-0">
          <h5 className="font-semibold text-[13.5px] text-[#1B1917] dark:text-[#F4EFE6]">
            3rd Year · Computer Engineering
          </h5>
          <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] truncate mt-0.5">
            Sinhgad College of Engineering, Vadgaon (Bk)
          </p>
        </div>
      </div>

      {/* Connect Links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <a
          href={developer.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="developer-github-link"
          className="h-11 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[13px] active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <Code2 className="size-4" />
          <span>GitHub</span>
          <ExternalLink className="size-3 opacity-60" />
        </a>

        <a
          href={`mailto:${developer.email}`}
          data-testid="developer-email-link"
          className="h-11 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-semibold text-[13px] active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <Mail className="size-4" />
          <span>Email</span>
          <ExternalLink className="size-3 opacity-60" />
        </a>

        <button
          type="button"
          onClick={handleCopyEmail}
          data-testid="developer-copy-email-btn"
          className="h-11 rounded-full bg-[var(--pastel-mint)]/35 dark:bg-[var(--pastel-mint)]/20 text-[#1B1917] dark:text-[#F4EFE6] font-semibold text-[13px] active:scale-95 transition-transform flex items-center justify-center gap-2 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="size-4 text-[#2F855A] dark:text-[#8AD4A0]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-4" />
              <span>Copy Email</span>
            </>
          )}
        </button>
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-[#ECE7DF] dark:border-white/10 flex items-center justify-between text-[11.5px] font-mono text-[#57524C] dark:text-[#B3ACA2]">
        <span>LuckyJadhav2808 / Invictus</span>
        <a
          href={developer.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[#1B1917] dark:hover:text-[#F4EFE6] inline-flex items-center gap-1 underline underline-offset-2"
        >
          <span>Source</span>
          <ExternalLink className="size-3" />
        </a>
      </div>
    </div>
  );
};
export default DeveloperInfoCard;
