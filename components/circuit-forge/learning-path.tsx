"use client";

import Link from "next/link";
import Image from "next/image";
import { useSyncExternalStore } from "react";
import { productVisual } from "@/lib/catalog";
import { initialProfile, readProfile, subscribeProfile } from "@/lib/circuit-forge/session";

const root = "/learn/engineering-lab";
const subscribeToPreview = () => () => {};
const levels = [
  { title: "Sensors", description: "Measure how light changes current.", id: "light-sensor", href: `${root}/play/light-sensor`, image: "/images/learning/circuit-photoresistor.webp", tone: "bg-amber-100" },
  { title: "Processor logic", description: "Route a signal through logic blocks.", id: "circuit-cube", href: `${root}/circuit-cube`, image: productVisual("digital-logic-trainer").src, tone: "bg-violet-100" },
  { title: "Circuits", description: "Wire an LED and test an input switch.", id: "light-the-led", href: `${root}/play/light-the-led`, image: "/images/learning/circuit-led.webp", tone: "bg-sky-100" },
] as const;

const hardware = [
  { title: "Logic ICs", detail: "Wire VCC, GND and gate inputs on a DIP-14 package.", href: "/learn/recipes/create?template=logic-ic", slug: "ttl-74xx-ic-kit" },
  { title: "Arduino", detail: "Plan an ultrasonic sensor experiment on an Uno.", href: "/learn/recipes/create?template=arduino", slug: "arduino-uno-r3" },
  { title: "STM32", detail: "Plan a digital input and LED output with GPIO.", href: "/learn/recipes/create?template=stm32", slug: "stm32-blue-pill" },
  { title: "Raspberry Pi", detail: "Create a hardware plan for a room monitor.", href: "/learn/recipes/create?template=raspberry-pi", slug: "raspberry-pi-4" },
  { title: "Robotics", detail: "Follow a physical obstacle-avoiding robot build.", href: "/learn/obstacle-avoiding-robot", slug: "robot-wheel-65mm" },
  { title: "NVIDIA Jetson", detail: "Plan a camera experiment for an edge AI developer kit.", href: "/learn/recipes/create?template=jetson", slug: null },
] as const;

export function LearningPath({ showProgress = false }: { showProgress?: boolean }) {
  const profile = useSyncExternalStore(showProgress ? subscribeProfile : subscribeToPreview, showProgress ? readProfile : initialProfile, initialProfile);
  const next = showProgress ? levels.findIndex(({ id }) => !Object.hasOwn(profile, id)) : -1;
  return (
    <section id="learning-levels" aria-labelledby="forge-levels" className="mt-10 scroll-mt-32 rounded-[28px] border border-line bg-soft/60 p-5 sm:mt-14 sm:p-8">
      <h2 id="forge-levels" className="text-3xl font-black tracking-tight text-ink sm:text-4xl">Your learning path</h2>
      <p className="mt-2 max-w-2xl text-base text-ink-2">Practise on the virtual bench, then pick a board or a chip for your next physical project.</p>
      <ol className="mt-6 grid gap-4 md:grid-cols-3">
        {levels.map(({ title, description, id, href, image, tone }, index) => {
          const complete = Object.hasOwn(profile, id);
          return (
            <li key={id}>
              <Link href={href} className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-white transition hover:border-brand ${index === next ? "border-brand-strong ring-1 ring-brand-strong" : "border-line"}`}>
                <span className={`relative block h-32 ${tone}`}><Image src={image} alt="" fill sizes="(min-width: 768px) 30vw, 90vw" className="object-contain p-3 motion-safe:transition-transform motion-safe:group-hover:scale-105" /></span>
                <span className="grid gap-1 p-4">
                  <span className="text-sm font-bold text-brand-strong">{complete ? "Complete" : `Level ${index + 1}`}</span>
                  <strong className="text-xl text-ink">{title}</strong>
                  <span className="text-sm text-ink-2">{description}</span>
                  <span className="pt-2 text-sm font-bold text-brand-strong underline underline-offset-4">{complete ? "Replay" : index === next ? "Continue here" : "Play level"}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <h3 className="mt-8 border-t border-line pt-6 text-xl font-black tracking-tight text-ink">Hardware projects</h3>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {hardware.map(({ title, detail, href, slug }) => (
          <li key={title}>
            <Link href={href} className="group grid h-full grid-cols-[64px_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-brand">
              {slug ? <Image src={productVisual(slug).src} width={64} height={64} alt="" className="size-16 rounded-lg bg-soft object-contain p-1" /> :
                <span aria-hidden className="grid size-16 place-items-center rounded-lg bg-ink text-[11px] font-black text-lime-300">JETSON</span>}
              <span>
                <strong className="block text-sm text-ink group-hover:text-brand-strong">{title}</strong>
                <span className="mt-1 block text-xs leading-relaxed text-subtle">{detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
