import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { profile, projects } from "../content/portfolio";
import { mountPortrait } from "../portrait/engine";
import { PORTRAIT_SIZE } from "../portrait/poses";
import "../styles/hero.css";

const links = [
  ["About", "#about"],
  ...(projects.length ? [["Projects", "#projects"]] : []),
];

export function Hero() {
  const { name, role, heroIntro, portrait } = profile;
  const [opening, setOpening] = useState(() =>
    portrait.animate && !window.scrollY && (!location.hash || location.hash === "#top") &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const intro = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const contact = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!portrait.animate) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function syncMotion() {
      cleanup?.();
      cleanup = undefined;
      if (motion.matches) setOpening(false);
      if (motion.matches || !stage.current || !wrap.current || !canvas.current || !contact.current) return;
      cleanup = mountPortrait({
        stage: stage.current,
        wrap: wrap.current,
        canvas: canvas.current,
        portraitSrc: portrait.src,
        contact: contact.current,
        intro: intro.current,
        onReveal: () => setOpening(false),
      });
    }

    let cleanup: (() => void) | undefined;
    syncMotion();
    motion.addEventListener("change", syncMotion);
    return () => {
      motion.removeEventListener("change", syncMotion);
      cleanup?.();
    };
  }, [portrait.animate, portrait.src]);

  return (
    <section className="hero" aria-labelledby="hero-title">
      {opening && (
        <div className="hero-cinema" aria-hidden="true">
          <div className="hero-camera">
            <canvas ref={intro} width={PORTRAIT_SIZE} height={PORTRAIT_SIZE} />
            <div className="hero-capture-frame" />
          </div>
        </div>
      )}
      <header className="hero-header">
        <nav className="hero-nav" aria-label="Main navigation">
          <div className="hero-nav-links">
            {links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
          </div>
          <a className="hero-header-contact" href="#contact">
            Contact <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </nav>
      </header>

      <div ref={stage} className="hero-stage">
        <div ref={wrap} className="hero-portrait-wrap">
          <div className="hero-portrait-inner" data-animated={portrait.animate}>
            <img
              src={`${import.meta.env.BASE_URL}${portrait.src}`}
              width={PORTRAIT_SIZE}
              height={PORTRAIT_SIZE}
              alt={portrait.alt}
              draggable={false}
              fetchPriority="high"
            />
            {portrait.animate && (
              <canvas ref={canvas} width={0} height={0} className="hero-portrait-canvas" aria-hidden="true" />
            )}
          </div>
        </div>

        <div className="hero-intro">
          <p className="hero-role">{role}</p>
          <h1 id="hero-title" className="hero-heading">
            Hi, I&rsquo;m <em>{name}.</em>
          </h1>
        </div>

        {projects.length > 0 && <a className="hero-work" href="#projects">
          <span className="hero-work-title">Selected <em>work.</em></span>
          <span className="hero-work-arrow"><ArrowDownRight aria-hidden="true" /></span>
        </a>}

        <div className="hero-footer">
          <p>{heroIntro}</p>
          <a ref={contact} href="#contact" className="hero-contact">
            Let&rsquo;s talk <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
