import { ArrowUpRight, Copy, Download } from "lucide-react";
import { useState, type FormEvent } from "react";
import { contactEmail, profile } from "../content/portfolio";

export function ContactForm() {
  const { name: recipient, contact } = profile;
  const [brief, setBrief] = useState("");
  const [status, setStatus] = useState("");

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const details = String(data.get("details")).trim();
    if (!name || !details) {
      setStatus("Add your name and a few details about the project.");
      return;
    }
    // Use the visitor’s email app when configured. The form has no server.
    const subject = `Portfolio inquiry from ${name}`;
    const message = `Name: ${name}\nEmail: ${data.get("email")}\nProject: ${data.get("type")}\n\n${details}`;
    setBrief(message);
    setStatus(contactEmail ? "Send the draft from your email app, or copy or download the brief below." : "Your brief is ready to copy or download.");
    if (contactEmail) window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief);
      setStatus("Brief copied.");
    } catch {
      setStatus("Copy is unavailable. You can download the brief below.");
    }
  }

  function downloadBrief() {
    const url = URL.createObjectURL(new Blob([brief], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "project-brief.txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <form className="contact-form" onSubmit={prepare} onChange={() => { setBrief(""); setStatus(""); }}>
      <div className="letter-header">
        <div className="letter-address">
          <p aria-hidden="true">From</p>
          <div className="contact-fields">
            <input name="name" aria-label="Your name" autoComplete="name" required maxLength={100} placeholder="Your name" />
            <input name="email" aria-label="Your email" type="email" autoComplete="email" required maxLength={254} placeholder="Your email" />
          </div>
        </div>
        <label className="letter-address"><span>Project</span>
          <select name="type">
            {contact.projectTypes.map((type) => <option key={type}>{type}</option>)}
          </select>
        </label>
      </div>
      <div className="letter-body">
        <p aria-hidden="true">Hi {recipient},</p>
        <textarea name="details" aria-label="A little about the project" rows={4} required maxLength={3000}
          placeholder="Here’s what I’m working on…" />
      </div>
      <div className="letter-actions">
        <button className="portfolio-button" type="submit">{contactEmail ? "Open email draft" : "Prepare project brief"} <ArrowUpRight size={17} aria-hidden="true" /></button>
        <p className="form-note" role="status">{status}</p>
        {brief && <div className="brief-actions">
          <button type="button" onClick={copyBrief}><Copy size={15} aria-hidden="true" /> Copy brief</button>
          <button type="button" onClick={downloadBrief}><Download size={15} aria-hidden="true" /> Download brief</button>
        </div>}
      </div>
    </form>
  );
}
