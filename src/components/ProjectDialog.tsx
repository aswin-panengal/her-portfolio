import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Project } from "../content/portfolio";
import { ProjectDemo } from "./ProjectDemo";

export function ProjectDialog({ project, close }: { project: Project | null; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (project && dialog && !dialog.open) dialog.showModal();
    if (!project && dialog?.open) dialog.close();
  }, [project]);

  return (
    <dialog ref={ref} className="project-dialog" aria-labelledby={project ? "project-title" : undefined}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onClose={close}>
      {project && <div className="dialog-content">
        <header>
          <div><p className="portfolio-label">{project.isConcept ? "Concept case study" : "Case study"}</p><h2 id="project-title">{project.title}</h2></div>
          <button type="button" className="dialog-close" onClick={() => ref.current?.close()} aria-label="Close case study"><X size={20} /></button>
        </header>
        <dl>
          <div><dt>Design question</dt><dd>{project.challenge}</dd></div>
          <div><dt>Approach</dt><dd>{project.approach}</dd></div>
          <div><dt>Scope</dt><dd>{project.scope}</dd></div>
        </dl>
        {project.demo && <ProjectDemo key={project.id} id={project.demo} />}
      </div>}
    </dialog>
  );
}
