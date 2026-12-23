import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const part = (name: string) => `[data-motion="${name}"]`;

type Cleanup = () => void;

function listen(el: Element, events: Record<string, () => void>): Cleanup {
  const entries = Object.entries(events);
  entries.forEach(([type, handler]) => el.addEventListener(type, handler));
  return () => entries.forEach(([type, handler]) => el.removeEventListener(type, handler));
}

function animateEntrances() {
  gsap
    .timeline({ defaults: { ease: "power3.out" } })
    .from(part("hero-copy"), { autoAlpha: 0, y: 36, duration: 0.9 })
    .from(part("hero-visual"), { autoAlpha: 0, y: 24, duration: 0.75 }, "-=0.65")
    .from(part("hero-intro"), { autoAlpha: 0, y: 24, duration: 0.75 }, "-=0.55");

  const reveal = (name: string, offset: gsap.TweenVars) =>
    gsap.from(part(name), {
      autoAlpha: 0,
      ...offset,
      duration: 0.8,
      ease: "power3.out",
      scrollTrigger: { trigger: part(name), start: "top 82%", once: true },
    });

  reveal("about-content", { y: 34 });
  reveal("technology-heading", { y: 34 });
  reveal("projects-heading", { x: 28 });

  gsap.utils.toArray<HTMLElement>(part("technology-category")).forEach((category) => {
    gsap.from(category.querySelector(part("technology-scene")), {
      autoAlpha: 0,
      y: 40,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: category, start: "top 84%", once: true },
    });
    gsap.from(category.querySelectorAll(part("technology-item")), {
      autoAlpha: 0,
      y: 22,
      stagger: 0.055,
      duration: 0.55,
      ease: "power2.out",
      scrollTrigger: { trigger: category, start: "top 84%", once: true },
    });
  });

  gsap.from(part("project-card"), {
    autoAlpha: 0,
    y: 38,
    rotationX: 4,
    transformOrigin: "center bottom",
    stagger: 0.16,
    duration: 0.85,
    ease: "power3.out",
    scrollTrigger: { trigger: part("projects"), start: "top 72%", once: true },
  });
}

function bindHeroTitle(): Cleanup[] {
  const title = document.querySelector(part("hero-title"));
  if (!title) return [];
  const [first, second] = title.querySelectorAll(part("hero-title-line"));

  return [
    listen(title, {
      pointerenter: () => {
        gsap.to(first, { y: -5, duration: 0.3, ease: "power2.out", overwrite: "auto" });
        gsap.to(second, {
          y: -5,
          scale: 1.035,
          textShadow: "0 0 28px rgba(104, 169, 255, 0.28)",
          duration: 0.35,
          ease: "power2.out",
          overwrite: "auto",
        });
      },
      pointerleave: () => {
        gsap.to([first, second], {
          y: 0,
          scale: 1,
          textShadow: "0 0 0 rgba(104, 169, 255, 0)",
          duration: 0.4,
          ease: "power2.out",
          overwrite: "auto",
        });
      },
    }),
  ];
}

function bindInteractive(canHover: boolean): Cleanup[] {
  return gsap.utils.toArray<HTMLElement>(part("interactive")).map((el) => {
    const icon = el.querySelector(part("interactive-icon"));
    const enter = () => {
      gsap.to(el, { y: -3, scale: 1.025, duration: 0.25, ease: "power2.out", overwrite: "auto" });
      if (icon) {
        gsap.to(icon, { y: -2, scale: 1.18, rotation: 8, duration: 0.25, ease: "back.out(1.7)", overwrite: "auto" });
      }
    };
    const leave = () => {
      gsap.to(el, { y: 0, scale: 1, duration: 0.3, ease: "power2.out", overwrite: "auto" });
      if (icon) {
        gsap.to(icon, { y: 0, scale: 1, rotation: 0, duration: 0.3, ease: "power2.out", overwrite: "auto" });
      }
    };

    return listen(el, {
      focus: enter,
      blur: leave,
      ...(canHover && { pointerenter: enter, pointerleave: leave }),
    });
  });
}

function bindTechnologyItems(): Cleanup[] {
  return gsap.utils.toArray<HTMLElement>(part("technology-item")).map((item) => {
    const icon = item.querySelector(part("technology-icon"));
    const name = item.querySelector("h4");

    return listen(item, {
      pointerenter: () => {
        gsap.to(item, { x: 5, duration: 0.25, ease: "power2.out", overwrite: "auto" });
        gsap.to(icon, {
          scale: 1.08,
          rotation: 4,
          backgroundColor: "rgba(104, 169, 255, 0.2)",
          duration: 0.3,
          ease: "back.out(1.7)",
          overwrite: "auto",
        });
        gsap.to(name, { color: "#68a9ff", duration: 0.2, ease: "power1.out", overwrite: "auto" });
      },
      pointerleave: () => {
        gsap.to(item, { x: 0, duration: 0.3, ease: "power2.out", overwrite: "auto" });
        gsap.to(icon, {
          scale: 1,
          rotation: 0,
          backgroundColor: "#1c2b3e",
          duration: 0.3,
          ease: "power2.out",
          overwrite: "auto",
        });
        gsap.to(name, { color: "#f3f0e8", duration: 0.2, ease: "power1.out", overwrite: "auto" });
      },
    });
  });
}

/** Runs every page animation, only when the visitor accepts motion. */
export function initMotion() {
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    animateEntrances();
    const cleanups = [
      ...bindInteractive(canHover),
      ...(canHover ? [...bindHeroTitle(), ...bindTechnologyItems()] : []),
    ];

    return () => cleanups.forEach((cleanup) => cleanup());
  });
}
