"use client";

import { MapPin, Play } from "lucide-react";
import { useState } from "react";

type Props = {
  provider: "youtube" | "google-maps" | "google-streetview" | "google-drive" | "iframe";
  src: string;
  id?: string;
  title?: string;
};

const LABEL: Record<Props["provider"], string> = {
  youtube: "Play the video",
  "google-maps": "Load the map",
  "google-streetview": "Look around in Street View",
  "google-drive": "Open the document",
  iframe: "Load the embedded page",
};
const HOST: Record<Props["provider"], string> = {
  youtube: "YouTube",
  "google-maps": "Google Maps",
  "google-streetview": "Google Street View",
  "google-drive": "Google Drive",
  iframe: "an outside site",
};

/**
 * A click-to-load facade (BRIEF.md §7 performance and privacy): nothing is requested from YouTube or
 * Google until the visitor asks for it. YouTube loads from the no-cookie domain.
 */
export function Embed({ provider, src, id, title }: Props) {
  const [on, setOn] = useState(false);
  const isVideo = provider === "youtube";
  const url = isVideo && id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : src;
  const name = title ?? (isVideo ? "Video from MREM" : provider === "google-streetview" ? "Street View of the MREM campus" : "Embedded content");

  return (
    <figure className="embed not-prose my-10">
      <div className={`relative overflow-hidden border border-line bg-[#050505] ${isVideo ? "aspect-video" : "aspect-[16/10] sm:aspect-[16/9]"}`}>
        {on ? (
          <iframe
            src={url}
            title={name}
            className="absolute inset-0 h-full w-full"
            allow={isVideo ? "autoplay; encrypted-media; picture-in-picture; fullscreen" : "fullscreen"}
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" onClick={() => setOn(true)} className="embed-facade group absolute inset-0 flex flex-col items-start justify-end gap-3 p-5 text-left sm:p-8">
            <span aria-hidden className="embed-glow" />
            <span className="relative inline-flex size-14 items-center justify-center rounded-full border border-line-strong bg-black/60 text-bone transition-[transform,border-color,background-color] duration-300 ease-rise group-hover:scale-105 group-hover:border-pale-gold group-hover:bg-sun-gold group-hover:text-black">
              {isVideo ? <Play aria-hidden size={20} strokeWidth={1.75} className="translate-x-px" /> : <MapPin aria-hidden size={20} strokeWidth={1.75} />}
            </span>
            <span className="relative">
              <span className="block text-[1.0625rem] font-medium text-bone">{LABEL[provider]}</span>
              <span className="type-caption block max-w-[52ch] text-bone-faint">
                {title ? `${title}. ` : ""}Loads from {HOST[provider]}.
              </span>
            </span>
          </button>
        )}
      </div>
    </figure>
  );
}
