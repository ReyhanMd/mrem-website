import { brand } from "@/lib/media";

/** MREM's seal, cut out of its white paper by the media pipeline. Decorative where a name sits beside it. */
export function Seal({ size = 40, className = "", alt = "" }: { size?: number; className?: string; alt?: string }) {
  const s1 = brand("seal64");
  const s2 = brand("seal128");
  const s3 = brand("seal256");
  if (!s1) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={size > 64 ? (s3 ?? s1) : s1}
      srcSet={`${s1} 64w, ${s2} 128w, ${s3} 256w`}
      sizes={`${size}px`}
      width={size}
      height={size}
      alt={alt}
      className={className}
      decoding="async"
    />
  );
}
