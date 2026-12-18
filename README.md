# Portfolio Template

A single-page portfolio for a designer or front-end developer. It includes an illustrated hero, a scroll-driven project gallery, case-study dialogs, and a contact form styled as a letter. Built with React, TypeScript, Vite, and plain CSS.

## Run it locally

Clone your fork or download and unzip a copy, then open a terminal in the project folder. Use Node.js 22.12 or newer. Node.js 20.19 also works.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Make it yours

| What to change | Where to edit |
| --- | --- |
| Name, wordmark, role, hero intro, About copy, and contact prompts | [`src/content/portfolio.ts`](src/content/portfolio.ts) |
| Project order, cover art, summaries, and case studies | The `projects` array in [`src/content/portfolio.ts`](src/content/portfolio.ts) and images in [`public/projects/`](public/projects/) |
| Portrait | `profile.portrait` in [`src/content/portfolio.ts`](src/content/portfolio.ts) and images in [`public/portrait/`](public/portrait/) |
| Site title, search description, and browser theme color | [`index.html`](index.html) |
| Colors, fonts, and spacing | [`src/styles/global.css`](src/styles/global.css), [`hero.css`](src/styles/hero.css), and [`portfolio.css`](src/styles/portfolio.css) |
| Optional contact email | Copy [`.env.example`](.env.example) to `.env.local` and fill in `VITE_CONTACT_EMAIL` |

### Replace the portrait

Add a square image with a transparent background to `public/portrait/`. Set `profile.portrait.src` to its path relative to `public/`, update the alt text, and set `profile.portrait.animate` to `false`. The included animation uses sprite sheets and face coordinates calibrated to the sample portrait.

### Add a project

Add a cover image to `public/projects/` and append an entry to the `projects` array. Give it a unique `id` and use a short `name` for the gallery navigation. Use `image.framed: true` for portrait covers that need extra space around the image.

```ts
{
  id: "studio-site",
  name: "Studio",
  title: "Ceramics Studio Website",
  category: "Web design",
  image: {
    src: "projects/studio.webp",
    alt: "Handmade bowls on a shelf in the ceramics studio",
    background: "#514238",
  },
  summary: "A website for a ceramics studio with a workshop calendar.",
  challenge: "Help visitors find classes that fit their skill level.",
  approach: "Show class size, prerequisites, and availability before booking.",
  scope: "Responsive website and class listings",
}
```

Set `isConcept: true` for concept work. Add a `demo` only if the project has a matching prototype in [`ProjectDemo.tsx`](src/components/ProjectDemo.tsx). The sample prototypes use local browser state. Visitors can browse the projects as a vertical list when reduced motion is enabled.

### Set up contact

Copy `.env.example` to `.env.local`, set `VITE_CONTACT_EMAIL` to an inbox you want to make public, and restart the dev server or rebuild. With an address set, the form prepares a draft in the visitor’s email app. Visitors can also copy or download the brief, including when the address is blank. Everything runs in the browser.

## Directory map

```text
public/
  portrait/        Portrait artwork and animation sheets
  projects/        Project cover images
src/
  components/      Hero, gallery, case studies, contact form, and page layout
  content/         Editable profile and project data
  portrait/        Canvas renderer, pose data, and entrance animation
  styles/          Global, hero, and portfolio styles
  main.tsx         React entry point
index.html         Page metadata and app shell
```

## Build and publish

```sh
npm run build
npm run preview
```

The production site is generated in `dist/`. Deploy that directory to a static host. The build uses relative asset paths, so it also works below a repository path on GitHub Pages.

To publish the source, create an empty GitHub repository and connect it to your local copy. If you cloned a fork, it already has a remote. Use `git remote -v` to see where it points.

```sh
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Before sharing your version, replace the sample copy and artwork, test the form, and choose a license for the code and assets you intend to share.
