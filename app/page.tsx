import { ViewTransition } from "react";
import { LightDriver } from "@/components/motion/LightDriver";
import { Hero } from "@/components/sections/hero/Hero";
import { Breath } from "@/components/sections/breath/Breath";
import { Vision } from "@/components/sections/vision/Vision";
import { Programmes } from "@/components/sections/programmes/Programmes";
import { Campus } from "@/components/sections/campus/Campus";
import { Life } from "@/components/sections/life/Life";
import { Placements } from "@/components/sections/placements/Placements";
import { Research } from "@/components/sections/research/Research";
import { Leadership } from "@/components/sections/leadership/Leadership";
import { Record } from "@/components/sections/record/Record";
import { Finale } from "@/components/sections/finale/Finale";

/**
 * Home: one day at MREM, from night to sunrise and back to night (MOTION.md §6). Each section sets
 * its own time of day (data-light); LightDriver blends between them as the page scrolls.
 */
export default function Home() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="page">
        <LightDriver />
        <Hero />
        <Breath />
        <Vision />
        <Programmes />
        <Campus />
        <Life />
        <Placements />
        <Research />
        <Leadership />
        <Record />
        <Finale />
      </div>
    </ViewTransition>
  );
}
