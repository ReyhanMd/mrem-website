"use client";

import * as NavigationMenu from "@radix-ui/react-navigation-menu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SectionMeta } from "@/lib/content/sections";

const isIn = (pathname: string, s: SectionMeta) =>
  pathname === s.href || pathname.startsWith(s.href + "/") || s.groups.some((g) => g.links.some((l) => pathname === l.href));

/** Desktop primary navigation: eight sections, each opening a full-width panel lit along its top edge. */
export function MainNav({ sections }: { sections: SectionMeta[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <NavigationMenu.Root className="main-nav hidden h-full nav:flex" delayDuration={60} skipDelayDuration={240} aria-label="Main">
      <NavigationMenu.List className="flex h-full items-center">
        {sections.map((s) => {
          const current = isIn(pathname, s);
          return (
            <NavigationMenu.Item key={s.id} value={s.id} className="h-full">
              <NavigationMenu.Trigger
                className="nav-trigger group relative flex h-full items-center px-3 text-[0.9375rem] font-medium text-bone-dim outline-none transition-colors duration-150 hover:text-bone focus-visible:text-bone data-[state=open]:text-bone"
                data-current={current || undefined}
                aria-current={current ? "true" : undefined}
              >
                {s.label}
                <span aria-hidden className="nav-trigger-light" />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className="nav-content">
                <div className="container-site grid grid-cols-12 gap-x-8 pb-12 pt-10">
                  <div className="col-span-4 pr-6">
                    <p className="type-h3 text-bone">{s.label}</p>
                    <p className="mt-3 max-w-[34ch] text-bone-dim">{s.summary}</p>
                    <NavigationMenu.Link asChild active={pathname === s.href}>
                      <Link href={s.href} className="link-light mt-6 inline-block text-[0.9375rem] font-medium text-pale-gold">
                        Go to {s.label}
                      </Link>
                    </NavigationMenu.Link>
                  </div>
                  <div className={`col-span-8 grid gap-x-8 gap-y-8 ${s.groups.length > 2 ? "grid-cols-3" : s.groups.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
                    {s.groups.map((g) => (
                      <div key={g.label}>
                        <p className="type-caption mb-3 text-bone-faint">{g.label}</p>
                        <ul className="space-y-0.5">
                          {g.links.map((l) => (
                            <li key={l.href + l.label}>
                              <NavigationMenu.Link asChild active={pathname === l.href}>
                                <Link
                                  href={l.href}
                                  className="nav-panel-link group/link flex items-baseline justify-between gap-3 py-1.5 text-bone-dim transition-colors duration-150 hover:text-bone data-[active]:text-bone"
                                >
                                  <span className="link-light">{l.label}</span>
                                  {l.note ? <span className="type-caption shrink-0 text-bone-faint">{l.note}</span> : null}
                                </Link>
                              </NavigationMenu.Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          );
        })}
      </NavigationMenu.List>
      <div className="nav-viewport-wrap">
        <NavigationMenu.Viewport className="nav-viewport" />
      </div>
    </NavigationMenu.Root>
  );
}
