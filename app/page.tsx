import Link from "next/link";
import { ViewTransition } from "react";
import { getProgrammes, getVisionMission } from "@/lib/content/loader";
import { SECTIONS } from "@/lib/content/sections";
import { siteConfig } from "@/lib/site";
import { ApplyButton } from "@/components/layout/ApplyButton";
import { IndexList } from "@/components/content/IndexList";
import { TimeOfDay } from "@/components/motion/TimeOfDay";

/** Home. Phase 1 renders the real content in plain order; Phase 2 replaces each part with its section. */
export default function Home() {
  const { vision, missions } = getVisionMission();
  const { programmes } = getProgrammes();
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="page">
        <TimeOfDay time="dawn" />
        <section className="container-site flex min-h-[92svh] flex-col justify-end pb-16 pt-[calc(var(--header-h)+48px)]">
          <h1>
            <span className="type-wordmark block text-bone">MREM</span>
            <span className="type-h3 mt-6 block max-w-[30ch] font-medium text-bone-dim">{siteConfig.name}</span>
          </h1>
          <p className="type-h2 mt-10 max-w-[18ch] text-bone">{siteConfig.slogan}.</p>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <ApplyButton size="lg" />
            <Link href="/programmes" className="link-light text-[1.0625rem] font-medium text-bone">
              See the programmes
            </Link>
          </div>
        </section>

        <section className="container-site border-t border-line py-24" aria-labelledby="vision">
          <h2 id="vision" className="type-caption text-bone-faint">
            Vision
          </h2>
          <p className="type-h3 mt-6 max-w-[34ch] text-bone">{vision}</p>
          <h2 className="type-caption mt-16 text-bone-faint">Mission</h2>
          <ol className="mt-6 grid gap-10 md:grid-cols-3">
            {missions.map((m) => (
              <li key={m.title}>
                <p className="text-[1.1875rem] font-semibold text-bone">{m.title}</p>
                <p className="mt-3 text-bone-dim">{m.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="container-site border-t border-line py-24" aria-labelledby="programmes">
          <h2 id="programmes" className="type-h2 mb-10 text-bone">
            Programmes
          </h2>
          <IndexList items={programmes.map((p) => ({ title: p.name, path: p.href + (p.level === "pg" && p.href === "/programmes/civil" ? "#mtech" : ""), hint: `${p.intake} seats` }))} />
        </section>

        <section className="container-site border-t border-line py-24" aria-labelledby="explore">
          <h2 id="explore" className="type-h2 mb-10 text-bone">
            Explore MREM
          </h2>
          <IndexList items={SECTIONS.map((s) => ({ title: s.label, path: s.href, hint: s.summary }))} />
        </section>
      </div>
    </ViewTransition>
  );
}
