import { ArrowUpRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { projects, type Project } from "../content/portfolio";

const scrollGalleryQuery = "(prefers-reduced-motion: no-preference) and (min-height: 600px) and (min-width: 320px)";
const readingPause = .25;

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
    let travel = 0;

    // Map the pinned section's scroll distance to the strip's horizontal position.
    function update() {
      if (!trackNode || !stripNode || !travel) return;
      const progress = Math.max(0, Math.min(1, -trackNode.getBoundingClientRect().top / travel));
      const position = progress * (lastIndex + 2 * readingPause) - readingPause;
      const current = Math.floor(position);
      // Leave a short reading pause at each project before the next slide starts.
      const phase = Math.max(0, Math.min(1, (position - current - readingPause) / (1 - 2 * readingPause)));
      const eased = phase * phase * (3 - 2 * phase);
      const offset = Math.max(0, Math.min(lastIndex, current + eased));
      const slide = offset - Math.floor(offset);
      const scrim = .88 * Math.min(1, slide * 10, (1 - slide) * 10);

      const translation = `${-100 * offset}%`;
      if (stripNode.style.getPropertyValue("--project-offset") !== translation) {
        stripNode.style.setProperty("--project-offset", translation);
        stageNode?.style.setProperty("--gallery-scrim", String(scrim));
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
      travel = trackNode.offsetHeight - stageNode.offsetHeight;
      update();
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(trackNode);
    observer.observe(stageNode);
    window.addEventListener("scroll", schedule, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      stageNode.style.removeProperty("--gallery-scrim");
      stripNode.style.removeProperty("--project-offset");
    };
  }, [lastIndex, scrollEnabled]);

  function jumpToProject(index: number) {
    if (!track.current || !stage.current) return;
    const distance = track.current.offsetHeight - stage.current.offsetHeight;
    const start = window.scrollY + track.current.getBoundingClientRect().top;
    // Land in the middle of the same reading pause used by update().
    window.scrollTo({
      top: start + distance * (index + readingPause) / (lastIndex + 2 * readingPause),
      behavior: "smooth",
    });
  }

  return (
    <div className="gallery-track" data-scroll={scrollEnabled} ref={track}
      style={{ "--gallery-travel": `${64 * (lastIndex + 2 * readingPause)}svh` } as CSSProperties}>
      <div className="gallery-stage" ref={stage}>
        <header className="work-heading">
          <h2 id="work-title">Selected work</h2>
        </header>
        <div className="gallery-window">
          <div className="gallery-strip" ref={strip}>
            {projects.map((item, index) => {
              const inactive = scrollEnabled && index !== activeIndex;
              return (
                <article className="project-feature" key={item.id} id={`gallery-${item.id}`}
                  aria-labelledby={`gallery-title-${item.id}`} aria-hidden={inactive || undefined}
                  style={{ "--project-color": item.image.background, "--project-position": `${index * 100}%` } as CSSProperties}>
                  <div className="project-caption">
                    <p className="project-category">{item.category}</p>
                    <h3 id={`gallery-title-${item.id}`}>{item.title}</h3>
                    <p>{item.summary}</p>
                    <button type="button" className="text-arrow" tabIndex={inactive ? -1 : undefined}
                      aria-haspopup="dialog" onClick={() => openProject(item)}>
                      View case study <ArrowUpRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="project-art">
                    <img src={`${import.meta.env.BASE_URL}${item.image.src}`} alt={item.image.alt}
                      loading={index < 2 ? "eager" : "lazy"} decoding="async" />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        {scrollEnabled && <nav className="project-index" aria-label="Jump to a project">
          {projects.map((item, index) => (
            <button key={item.id} ref={(node) => { indexButtons.current[index] = node; }}
              type="button" aria-label={item.name} aria-controls={`gallery-${item.id}`}
              aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => jumpToProject(index)}>
              <span>{item.name}</span>
            </button>
          ))}
        </nav>}
      </div>
    </div>
  );
}
