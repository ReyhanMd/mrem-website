/**
 * The home page's campus section (MOTION.md 6.6, revised): what the campus holds, each line condensed
 * from MREM's own facility pages, each photo one MREM published on that page (keyed by its source
 * URL in the media manifest). Photos with identifiable people at an event are left out here.
 */
export type Station = {
  id: string;
  title: string;
  text: string;
  href: string;
  link: string;
  /** Source URL of the photo on mrem.ac.in, resolved through lib/media contentImage. */
  photo?: string;
  alt?: string;
  /** Which edge the photo bleeds off on a wide screen. */
  side?: "left" | "right";
};

export const STATIONS: Station[] = [
  {
    id: "buses",
    title: "Six bus routes across the city",
    text: "The college runs its own buses from RTC X Roads, ECIL Nagaram, Hafeezpet, Bachupally, Attapur and Sangareddy, and state transport buses run to the college as well.",
    href: "/campus/transport",
    link: "Routes, stops and timings",
    photo: "https://mrem.ac.in/wp-content/uploads/2023/06/WhatsApp-Image-2023-06-21-at-5.31.13-PM-e1687352853152-1024x578.jpeg",
    alt: "Three yellow MREM college buses parked in a row under the trees.",
    side: "right",
  },
  {
    id: "library",
    title: "33,961 books, 72 national and 12 international journals, and seats for 150 readers.",
    text: "The central library also opens NPTEL lectures, DELNET inter-library loans and e-ShodhSindhu, and its catalogue can be searched from on or off campus.",
    href: "/campus/library",
    link: "The library",
  },
  {
    id: "courts",
    title: "The courts in front of the blocks",
    text: "Blue courts with basketball hoops, laid out in front of the red and cream blocks, are also where the college gathers for yoga.",
    href: "/campus/yoga-centre",
    link: "Yoga centre",
    photo: "https://mrem.ac.in/wp-content/uploads/2024/11/940428606-400x284.jpg",
    alt: "Rows of students stretching on the blue courts, the red and cream college blocks and palms behind them.",
    side: "left",
  },
  {
    id: "arena",
    title: "The MREM Arena and Indoor Sports Gymnasium",
    text: "A multi-station gym, treadmills and cross-trainers, table tennis and carrom, under one roof.",
    href: "/campus/gym",
    link: "Gym and indoor sports",
    photo: "https://mrem.ac.in/wp-content/uploads/2024/11/A40I7937-2-400x284.jpg",
    alt: "The multi-station gym in the indoor sports hall, white frames on a polished floor.",
    side: "right",
  },
];

export const CARE: Station[] = [
  {
    id: "medical",
    title: "Doctors on the panel",
    text: "Dr B. Harith Reddy (MBBS, DNB General Medicine) and Dr V. Srinitha Reddy (MBBS, FCPS Obstetrics and Gynaecology) visit for health check-ups.",
    href: "/campus/medical-centre",
    link: "Medical centre",
  },
  {
    id: "hostels",
    title: "Hostels close by",
    text: "Hostels for men and women near the college, run by Sri Gayatri Hostels under an MoU with MREM, with mineral water, hot water, power backup, first aid and a college bus to class.",
    href: "/campus/hostels",
    link: "Hostels",
  },
];
