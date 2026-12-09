import type { MediaEntry } from "@/lib/media";
import { srcSet } from "@/lib/media";

type Props = {
  media: MediaEntry;
  /** CSS `sizes`. Defaults to the largest width the image can be shown at (half its width on 2x screens). */
  sizes?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  alt?: string;
  focus?: [number, number];
  /** Fill the parent (object-fit cover) instead of keeping intrinsic size. */
  fill?: boolean;
};

/**
 * A self-hosted responsive image from the media pipeline: AVIF where available, WebP otherwise,
 * with a blurred preview underneath while it loads. Never asks for a size larger than the source.
 */
export function Picture({ media, sizes, className = "", imgClassName = "", priority = false, alt, focus, fill = false }: Props) {
  const largest = media.webp[media.webp.length - 1];
  const fallbackSizes = `(min-width: 768px) ${Math.round(media.width / 1.15)}px, ${Math.round(media.width / 2)}px`;
  return (
    <picture
      className={`${fill ? "absolute inset-0" : "relative block"} overflow-hidden ${className}`}
      style={media.lqip ? { backgroundImage: `url(${media.lqip})`, backgroundSize: "cover", backgroundPosition: focus ? `${focus[0]}% ${focus[1]}%` : "center" } : undefined}
    >
      {media.avif?.length ? <source type="image/avif" srcSet={srcSet(media.avif)} sizes={sizes ?? fallbackSizes} /> : null}
      <source type="image/webp" srcSet={srcSet(media.webp)} sizes={sizes ?? fallbackSizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={largest.src}
        width={media.width}
        height={media.height}
        alt={alt ?? media.alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={`${fill ? "h-full w-full object-cover" : "h-auto w-full"} ${imgClassName}`}
        style={focus ? { objectPosition: `${focus[0]}% ${focus[1]}%` } : undefined}
      />
    </picture>
  );
}
