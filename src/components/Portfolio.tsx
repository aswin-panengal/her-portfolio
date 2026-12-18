import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { contactEmail, profile, projects, type Project } from "../content/portfolio";
import { ContactForm } from "./ContactForm";
import { ProjectDialog } from "./ProjectDialog";
import { ProjectGallery } from "./ProjectGallery";
import "../styles/portfolio.css";

export function Portfolio() {
  const { name, role, about, contact, workIntro } = profile;
  const [project, setProject] = useState<Project | null>(null);

  return (
    <div className="portfolio">
      <section id="about" className="about-section" aria-labelledby="about-title">
        <div className="portfolio-shell">
          <p className="portfolio-label">About {name}</p>
          <h2 id="about-title">
            <span>{about.firstLine}</span>{" "}
            <span><em>{about.emphasis}</em>{" "}{about.secondLine}</span>
          </h2>
          <div className="about-details">
            <p>{about.bio}</p>
            {projects.length > 0 && <a href="#projects" className="text-arrow">Explore my work <ArrowDown size={16} aria-hidden="true" /></a>}
          </div>
        </div>
      </section>
      {projects.length > 0 && <section id="projects" className="work-section portfolio-shell" aria-labelledby="work-title">
        <header className="work-heading">
          <h2 id="work-title">Selected work</h2>
          {workIntro && <p>{workIntro}</p>}
        </header>
        <ProjectGallery openProject={setProject} />
      </section>}
      <section id="contact" className="contact-section" aria-labelledby="contact-title">
        <div className="contact-layout portfolio-shell">
          <div className="contact-intro">
            <h2 id="contact-title">{contact.heading}{" "}<em>{contact.emphasis}</em></h2>
            {contactEmail && <a className="text-arrow" href={`mailto:${contactEmail}`}>{contactEmail} <ArrowUpRight size={16} aria-hidden="true" /></a>}
          </div>
          <ContactForm />
        </div>
      </section>
      <footer className="portfolio-footer portfolio-shell">
        <p>{name} <span>· {role}</span></p>
        <a className="text-arrow" href="#top">Back to top <ArrowUp size={16} aria-hidden="true" /></a>
      </footer>
      <ProjectDialog project={project} close={() => setProject(null)} />
    </div>
  );
}
