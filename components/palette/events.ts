/** The palette is opened from several places (header, mobile menu, keyboard); they talk through one event. */
export const PALETTE_EVENT = "mrem:palette";
export const openPalette = () => window.dispatchEvent(new CustomEvent(PALETTE_EVENT));
