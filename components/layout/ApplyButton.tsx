import { applyLabel, siteConfig } from "@/lib/site";

/**
 * The persistent Apply action (BRIEF.md §4). A full pill is used only here: it echoes the sun.
 * It opens MREM's own admissions form, held in site.config.ts.
 */
export function ApplyButton({ className = "", size = "sm", label = applyLabel }: { className?: string; size?: "sm" | "lg"; label?: string }) {
  return (
    <a
      href={siteConfig.admissions.applyUrl}
      target="_blank"
      rel="noopener"
      className={`apply-btn group relative isolate inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-sun-gold font-semibold text-black ${
        size === "lg" ? "h-14 px-8 text-[1.0625rem]" : "h-10 px-5 text-[0.9375rem]"
      } ${className}`}
    >
      <span className="relative z-10 whitespace-nowrap">{label}</span>
      <span className="sr-only"> (opens MREM's admission form in a new tab)</span>
    </a>
  );
}
