import { ViewTransition } from "react";
import { SECTIONS } from "@/lib/content/sections";
import { IndexList } from "@/components/content/IndexList";
import { LightDriver } from "@/components/motion/LightDriver";
import { Hero } from "@/components/sections/hero/Hero";
import { Vision } from "@/components/sections/vision/Vision";
import { Programmes } from "@/components/sections/programmes/Programmes";

/** Home. Phase 1 renders the real content in plain order; Phase 2 replaces each part with its section. */
export default function Home() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="page">
        <LightDriver />
        <Hero />

        <Vision />

        <Programmes />

        <section className="container-site border-t border-line py-24" aria-labelledby="explore" data-light="evening">
          <h2 id="explore" className="type-h2 mb-10 text-bone">
            Explore MREM
          </h2>
          <IndexList items={SECTIONS.map((s) => ({ title: s.label, path: s.href, hint: s.summary }))} />
        </section>
      </div>
    </ViewTransition>
  );
}
