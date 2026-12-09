/**
 * The photographs the designed sections use, chosen in IMAGE_AUDIT.md §4. Each gets the full
 * width ladder in AVIF and WebP. Alt text and captions describe what is shown and when, from the
 * audit; nothing here is invented. `time` says which time of day in the light system it suits.
 */
export type Curated = {
  id: string;
  file: string; // under assets/raw
  alt: string;
  caption: string;
  time: "noon" | "dusk" | "night" | "day";
  /** Focal point for object-position, in percent. */
  focus?: [number, number];
};

export const CURATED: Curated[] = [
  {
    id: "main-block-flag",
    file: "2024/01/IMG_8921.jpg",
    alt: "Staff salute as the national flag is raised in front of MREM's main block, the college name in red over the porch, palms on either side.",
    caption: "Independence Day 2023, in front of the main block.",
    time: "noon",
    focus: [45, 40],
  },
  {
    id: "aerial-main-block",
    file: "2024/05/College_Image-1.png",
    alt: "An aerial view of MREM's main block in soft evening light: the central entrance with the MREM lettering, palms, steps and the aircraft on the front lawn.",
    caption: "The main block from the air.",
    time: "dusk",
    focus: [50, 50],
  },
  {
    id: "ncc-march-past",
    file: "2026/03/DSC02451.jpg",
    alt: "The NCC contingent marching past in step on Republic Day 2026, palms and the campus blocks behind.",
    caption: "Republic Day 2026: the NCC march past.",
    time: "noon",
    focus: [55, 55],
  },
  {
    id: "srk-block",
    file: "2026/03/DSC02229.jpg",
    alt: "Guests walk out of the SRK Block entrance, escorted by NCC cadets, on Republic Day 2026.",
    caption: "Republic Day 2026 at the SRK Block.",
    time: "noon",
    focus: [55, 45],
  },
  {
    id: "assembly-ground",
    file: "2024/01/IMG_8857.jpg",
    alt: "Staff, cadets and students stand in formation on the ground under a wide monsoon sky, a campus block to the right.",
    caption: "Independence Day 2023 on the ground.",
    time: "day",
    focus: [45, 60],
  },
  {
    id: "yoga-day-courts",
    file: "2024/11/968717624.jpg",
    alt: "Students doing yoga on the blue courts on Yoga Day 2024, with the long cream and red blocks and palms behind.",
    caption: "Yoga Day 2024 on the courts.",
    time: "noon",
    focus: [50, 55],
  },
  {
    id: "ignite-stage-dusk",
    file: "2024/07/AND01494.jpg",
    alt: "The Ignite '24 annual day stage lit at dusk, its lighting rig in front of the red MREM block.",
    caption: "Ignite '24, the annual day.",
    time: "dusk",
    focus: [50, 50],
  },
  {
    id: "symphonia-crowd",
    file: "2024/07/DSC09261-2.jpg",
    alt: "Students in the crowd at night under falling confetti and blue stage light at Symphonia 2K24.",
    caption: "Symphonia 2K24.",
    time: "night",
    focus: [50, 55],
  },
  {
    id: "symphonia-stage",
    file: "2024/07/DSC09387-2.jpg",
    alt: "A guitarist and a violinist play on the Symphonia 2K24 stage in purple light.",
    caption: "Symphonia 2K24, on stage.",
    time: "night",
    focus: [55, 45],
  },
  {
    id: "arena-kabaddi",
    file: "2024/01/IMG_0742.jpg",
    alt: "A kabaddi tackle on the dirt court at Arena 2K23, spectators watching from the bank behind.",
    caption: "Arena 2K23, inter-college sports.",
    time: "day",
    focus: [45, 50],
  },
  {
    id: "ncc-main-block-steps",
    file: "2024/01/IMG_8963.jpg",
    alt: "NCC cadets in uniform lined up on the steps of the main block on Independence Day 2023.",
    caption: "NCC cadets at the main block, Independence Day 2023.",
    time: "noon",
    focus: [50, 55],
  },
  {
    id: "techsphere-main-block",
    file: "2024/01/IMG_5978.jpg",
    alt: "The main block hung with Techsphere 2K23 banners, the flag on the tower.",
    caption: "Techsphere 2K23.",
    time: "day",
    focus: [50, 45],
  },
  {
    id: "principal",
    file: "2024/05/principal-1.jpg",
    alt: "MREM's Principal, seated at the office desk.",
    caption: "The Principal.",
    time: "day",
    focus: [50, 35],
  },
  {
    id: "secretary",
    file: "2024/05/Sec.jpg",
    alt: "MREM's Secretary, seated at the office desk.",
    caption: "The Secretary.",
    time: "day",
    focus: [50, 35],
  },
];
