/**
 * The frame engine (MOTION.md §5, revised: a WebP image sequence on a 2D canvas instead of WebCodecs,
 * which keeps the home page inside its JavaScript budget).
 *
 * - Loads coarse to fine: every 8th frame, then every 4th, 2nd, and the rest, so the whole film can be
 *   scrubbed early and sharpens as it loads. Save-Data and slow connections stop at every 4th.
 * - Keeps the encoded files and decodes only the frames near the playhead, at the size they are drawn,
 *   into a small least-recently-used set of bitmaps (a decoded 1600x900 frame is 5.8 MB).
 * - Draws the two loaded frames either side of the position and blends them by the fraction, so 144
 *   frames move continuously at any refresh rate.
 */

/** `v` is the film's version from its manifest: a re-rendered film gets new URLs, so no cache serves the old frames. */
export type FrameSource = { base: string; frames: number; width: number; height: number; v?: string };

const pad = (i: number) => String(i).padStart(3, "0");

type Conn = { saveData?: boolean; effectiveType?: string };

const slowConnection = () => {
  const c = (navigator as Navigator & { connection?: Conn }).connection;
  return !!c && (c.saveData === true || /(^|-)2g$|^3g$/.test(c.effectiveType ?? ""));
};

export class FrameSequence {
  private readonly blobs: (Blob | undefined)[];
  private readonly bitmaps = new Map<number, ImageBitmap>();
  private readonly decoding = new Set<number>();
  private readonly abort = new AbortController();
  private decodeW = 0;
  private decodeH = 0;
  private maxBitmaps = 12;
  private lastDrawn = -1;
  private direction = 1;
  private destroyed = false;
  /** Called when a frame that may change the picture becomes available. */
  onUpdate: () => void = () => {};

  constructor(private readonly src: FrameSource) {
    this.blobs = new Array(src.frames);
  }

  /** The size frames are decoded at: the drawn size, never larger than the source. */
  setDrawSize(w: number, h: number) {
    const scale = Math.min(1, Math.max(w / this.src.width, h / this.src.height));
    const dw = Math.round(this.src.width * scale);
    const dh = Math.round(this.src.height * scale);
    if (Math.abs(dw - this.decodeW) < 32) return;
    this.decodeW = dw;
    this.decodeH = dh;
    for (const b of this.bitmaps.values()) b.close();
    this.bitmaps.clear();
    this.maxBitmaps = Math.max(6, Math.min(32, Math.floor((72 * 1024 * 1024) / (dw * dh * 4))));
  }

  async load() {
    const order: number[] = [];
    const seen = new Set<number>();
    const strides = slowConnection() ? [8, 4] : [8, 4, 2, 1];
    for (const s of strides)
      for (let i = 0; i < this.src.frames; i += s)
        if (!seen.has(i)) {
          seen.add(i);
          order.push(i);
        }
    if (!seen.has(this.src.frames - 1)) order.push(this.src.frames - 1);
    let next = 0;
    const worker = async () => {
      while (next < order.length && !this.destroyed) {
        const i = order[next++];
        try {
          const res = await fetch(`${this.src.base}${pad(i)}.webp${this.src.v ? `?v=${this.src.v}` : ""}`, { signal: this.abort.signal });
          if (!res.ok) continue;
          this.blobs[i] = await res.blob();
          if (this.lastDrawn < 0 || Math.abs(i - this.lastDrawn) <= 8) this.onUpdate();
        } catch {
          return; // aborted or offline: what has loaded keeps working
        }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  }

  private ensure(i: number) {
    if (i < 0 || i >= this.src.frames || !this.blobs[i] || this.bitmaps.has(i) || this.decoding.has(i) || !this.decodeW) return;
    this.decoding.add(i);
    createImageBitmap(this.blobs[i]!, { resizeWidth: this.decodeW, resizeHeight: this.decodeH, resizeQuality: "high" })
      .then((bmp) => {
        this.decoding.delete(i);
        if (this.destroyed) return bmp.close();
        this.bitmaps.set(i, bmp);
        while (this.bitmaps.size > this.maxBitmaps) {
          // evict the frame furthest from the playhead
          let far = -1, dist = -1;
          for (const k of this.bitmaps.keys()) {
            const d = Math.abs(k - this.lastDrawn);
            if (d > dist) [far, dist] = [k, d];
          }
          this.bitmaps.get(far)?.close();
          this.bitmaps.delete(far);
        }
        this.onUpdate();
      })
      .catch(() => this.decoding.delete(i));
  }

  /** The nearest loaded frames at or below and at or above position f. */
  private around(f: number): [number, number] {
    let a = Math.floor(f), b = Math.ceil(f);
    while (a > 0 && !this.blobs[a]) a--;
    while (b < this.src.frames - 1 && !this.blobs[b]) b++;
    if (!this.blobs[a]) a = b;
    if (!this.blobs[b]) b = a;
    return [a, b];
  }

  /** Where the crop sits across the frame when the canvas is narrower than the film: 0 left, 0.5 centred, 1 right. */
  focusX = 0.5;

  /** Draws film position f (0 to frames - 1) to cover the canvas. Returns false while nothing is ready. */
  draw(ctx: CanvasRenderingContext2D, f: number): boolean {
    const [a, b] = this.around(f);
    if (this.lastDrawn >= 0 && a !== this.lastDrawn) this.direction = a > this.lastDrawn ? 1 : -1;
    this.lastDrawn = a;
    this.ensure(a);
    this.ensure(b);
    for (let k = 1; k <= 3; k++) this.ensure(this.around(f + this.direction * k * 1.5)[this.direction > 0 ? 1 : 0]);

    const A = this.bitmaps.get(a);
    const B = this.bitmaps.get(b);
    const { width: cw, height: ch } = ctx.canvas;
    const cover = (bmp: ImageBitmap, alpha: number) => {
      const s = Math.max(cw / bmp.width, ch / bmp.height);
      const w = bmp.width * s, h = bmp.height * s;
      ctx.globalAlpha = alpha;
      ctx.drawImage(bmp, (cw - w) * this.focusX, (ch - h) / 2, w, h);
    };
    if (A && B) {
      cover(A, 1);
      if (b !== a) cover(B, (f - a) / (b - a));
    } else {
      // not decoded yet: hold the nearest decoded frame rather than flash black
      let near: ImageBitmap | undefined, dist = Infinity;
      for (const [k, bmp] of this.bitmaps) {
        const d = Math.abs(k - f);
        if (d < dist) [near, dist] = [bmp, d];
      }
      if (!near) return false;
      cover(near, 1);
    }
    ctx.globalAlpha = 1;
    return true;
  }

  destroy() {
    this.destroyed = true;
    this.abort.abort();
    for (const b of this.bitmaps.values()) b.close();
    this.bitmaps.clear();
  }
}
