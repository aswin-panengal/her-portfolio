import { ArrowUpRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { projects, type Project } from "../content/portfolio";

const scrollGalleryQuery = "(prefers-reduced-motion: no-preference) and (min-height: 560px)";

export function ProjectGallery({ openProject }: { openProject: (project: Project) => void }) {
  const [scrollEnabled, setScrollEnabled] = useState(() => projects.length > 1 && matchMedia(scrollGalleryQuery).matches);
  const [activeIndex, setActiveIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const indexButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const lastIndex = projects.length - 1;

  useEffect(() => {
    const media = matchMedia(scrollGalleryQuery);
    const sync = () => setScrollEnabled(projects.length > 1 && media.matches);
    media.addEventListener("change", sync);
    sync();
    return () => media.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    const trackNode = track.current;
    const stageNode = stage.current;
    const stripNode = strip.current;
    if (!scrollEnabled || !trackNode || !stageNode || !stripNode) return;

    let frame = 0;
    let previousIndex = -1;
    let stickyTop = 0;
    let travel = 0;

    // Map the pinned section's scroll distance to the strip's horizontal position.
    function update() {
      if (!trackNode || !stripNode || !travel) return;
      const progress = Math.max(0, Math.min(1, (stickyTop - trackNode.getBoundingClientRect().top) / travel));
      const position = progress * (lastIndex + 1) - .5;
      const current = Math.floor(position);
      // Hold each project briefly on either side of the slide.
      const phase = Math.max(0, Math.min(1, (position - current - .2) / .6));
      const eased = phase * phase * (3 - 2 * phase);
      const offset = Math.max(0, Math.min(lastIndex, current + eased));

      const translation = `${-100 * offset}%`;
      if (stripNode.style.getPropertyValue("--project-offset") !== translation) {
        stripNode.style.setProperty("--project-offset", translation);
      }
      const index = Math.round(offset);
      if (index !== previousIndex) {
        // Keep keyboard focus visible when scrolling the focused project offscreen.
        if (stripNode.contains(document.activeElement)) {
          indexButtons.current[index]?.focus({ preventScroll: true });
        }
        previousIndex = index;
        setActiveIndex(index);
      }
    }

    function schedule() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    }

    function measure() {
      if (!stageNode || !trackNode) return;
      stageNode.style.setProperty("--gallery-stage-height", `${stageNode.offsetHeight}px`);
      stickyTop = parseFloat(getComputedStyle(stageNode).top);
      travel = trackNode.offsetHeight - stageNode.offsetHeight;
      update();
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(trackNode);
    observer.observe(stageNode);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      stageNode.style.removeProperty("--gallery-stage-height");
      stripNode.style.removeProperty("--project-offset");
    };
  }, [lastIndex, scrollEnabled]);

  function jumpToProject(index: number) {
    if (!track.current || !stage.current) return;
    const stickyTop = parseFloat(getComputedStyle(stage.current).top);
    const distance = track.current.offsetHeight - stage.current.offsetHeight;
    const start = window.scrollY + track.current.getBoundingClientRect().top - stickyTop;
    window.scrollTo({ top: start + distance * (index + .5) / projects.length, behavior: "smooth" });
  }

  return (
    <div className="gallery-track" data-scroll={scrollEnabled} ref={track}
      style={{ "--gallery-travel": `${50 * projects.length}svh` } as CSSProperties}>
      <div className="gallery-stage" ref={stage}>
        {scrollEnabled && <nav className="project-index" aria-label="Jump to a project">
          {projects.map((item, index) => (
            <button key={item.id} ref={(node) => { indexButtons.current[index] = node; }}
              type="button" aria-controls={`gallery-${item.id}`} aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => jumpToProject(index)}>
              {item.name}
            </button>
          ))}
        </nav>}
        <div className="gallery-window">
          <div className="gallery-strip" ref={strip}>
            {projects.map((item, index) => {
              const inactive = scrollEnabled && index !== activeIndex;
              return (
                <article className="project-feature" key={item.id} id={`gallery-${item.id}`} aria-hidden={inactive || undefined}>
                  <div className="project-art" data-framed={item.image.framed}
                    style={{ backgroundColor: item.image.background }}>
                    <img src={`${import.meta.env.BASE_URL}${item.image.src}`} alt={item.image.alt} loading="lazy" decoding="async" />
                  </div>
                  <div className="project-caption">
                    <p className="portfolio-label">{item.category}</p>
                    <h3>{item.title}</h3>
                    <p>{item.summary}</p>
                    <button type="button" className="text-arrow" tabIndex={inactive ? -1 : undefined}
                      aria-haspopup="dialog" onClick={() => openProject(item)}>
                      View case study <ArrowUpRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
