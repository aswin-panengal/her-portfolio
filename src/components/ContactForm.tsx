import { Mail, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { contactEmail, profile } from "../content/portfolio";

type Letter = { body: string; emailUrl: string };

export function ContactForm() {
  const { name: recipient, contact } = profile;
  const [letter, setLetter] = useState<Letter | null>(null);
  const [phase, setPhase] = useState<"writing" | "folding" | "ready">("writing");
  const [status, setStatus] = useState("");
  const [showDownload, setShowDownload] = useState(false);
  const nameField = useRef<HTMLInputElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (phase === "ready") resultHeading.current?.focus();
  }, [phase]);

  function finish(draft: Letter) {
    setPhase("ready");
    if (draft.emailUrl) window.location.href = draft.emailUrl;
  }

  function fold(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase !== "writing") return;

    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const details = String(data.get("details")).trim();
    if (!name || !details) {
      setStatus("Add your name and a short note about the project.");
      return;
    }

    const subject = encodeURIComponent(`Project inquiry from ${name}`);
    const body = `Hi ${recipient},\n\n${details}\n\n${name}\n${data.get("email")}\nProject: ${data.get("type")}`;
    const emailUrl = contactEmail ? `mailto:${contactEmail}?subject=${subject}&body=${encodeURIComponent(body)}` : "";
    const draft = { body, emailUrl };

    setLetter(draft);
    setStatus("");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish(draft);
    } else {
      setPhase("folding");
    }
  }

  async function copyLetter() {
    if (!letter) return;
    try {
      await navigator.clipboard.writeText(letter.body);
      setStatus("Letter copied.");
    } catch {
      setShowDownload(true);
      setStatus("You can download your letter instead.");
    }
  }

  function editLetter() {
    setPhase("writing");
    setLetter(null);
    setStatus("");
    setShowDownload(false);
    requestAnimationFrame(() => nameField.current?.focus());
  }

  return (
    <div className="contact-letter" data-phase={phase}>
      <div className="letter-sheet" onAnimationEnd={(event) => {
        if (event.animationName === "fold-letter" && phase === "folding" && letter) finish(letter);
      }}>
        <form className="contact-form" onSubmit={fold} onChange={() => { if (status) setStatus(""); }}>
          <fieldset disabled={phase !== "writing"}>
            <p className="letter-greeting">Hi {recipient},</p>
            <div className="letter-fields">
              <label>
                Your name
                <input ref={nameField} name="name" autoComplete="name" required maxLength={100} />
              </label>
              <label>
                Your email
                <input name="email" type="email" autoComplete="email" required maxLength={254} />
              </label>
              <label className="letter-wide">
                What kind of project?
                <select name="type" required defaultValue="">
                  <option value="" disabled>Select a project type</option>
                  {contact.projectTypes.map((type) => <option key={type}>{type}</option>)}
                </select>
              </label>
              <label className="letter-wide">
                A little about the project
                <textarea name="details" rows={3} required maxLength={3000}
                  placeholder="What are you making? Share a timeline or budget if you have one." />
              </label>
            </div>
            <div className="letter-actions">
              <button className="letter-send" type="submit">
                Fold &amp; send <Send size={16} aria-hidden="true" />
              </button>
              <p className="letter-status" role="status">{phase === "writing" ? status : ""}</p>
            </div>
          </fieldset>
        </form>
      </div>

      {phase === "ready" && letter && <div className="letter-result">
        <Mail size={28} strokeWidth={1.4} aria-hidden="true" />
        <h3 ref={resultHeading} tabIndex={-1}>{letter.emailUrl ? "Your email draft is ready." : "Your letter is ready."}</h3>
        <p>{letter.emailUrl ? "Send it from your email app." : "Copy your letter to share it directly."}</p>
        <div className="letter-result-actions">
          {letter.emailUrl && <a className="text-arrow" href={letter.emailUrl}>Open email draft</a>}
          <button className="text-arrow" type="button" onClick={copyLetter}>Copy letter</button>
          <button className="text-arrow" type="button" onClick={editLetter}>Edit letter</button>
          {showDownload && <a className="text-arrow" download="project-inquiry.txt"
            href={`data:text/plain;charset=utf-8,${encodeURIComponent(letter.body)}`}>Download letter</a>}
        </div>
        <p className="letter-status" role="status">{status}</p>
      </div>}
    </div>
  );
}
