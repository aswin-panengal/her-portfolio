# Portfolio Template

A single-page portfolio for a designer or front-end developer. It includes an illustrated hero, a scroll-driven project gallery, case-study dialogs, and a contact form styled as a letter. Built with React, TypeScript, Vite, and plain CSS.

## Run it locally

Open a terminal in the project folder with Node.js 22.12 or later. On Node.js 20, use 20.19 or later.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Make it yours

| What to change | Where to edit |
| --- | --- |
| Name, role, hero intro, About copy, and contact prompts | [`src/content/portfolio.ts`](src/content/portfolio.ts) |
| Project order, cover art, summaries, and case studies | The `projects` array in [`src/content/portfolio.ts`](src/content/portfolio.ts) and images in [`public/projects/`](public/projects/) |
| Portrait | `profile.portrait` in [`src/content/portfolio.ts`](src/content/portfolio.ts) and images in [`public/portrait/`](public/portrait/) |
| Site title, search description, and browser theme color | [`index.html`](index.html) |
| Colors, fonts, and spacing | [`src/styles/global.css`](src/styles/global.css), [`hero.css`](src/styles/hero.css), and [`portfolio.css`](src/styles/portfolio.css) |
| Optional contact email | Copy [`.env.example`](.env.example) to `.env.local` and fill in `VITE_CONTACT_EMAIL` |

### Create a character reference

1. Draw, photograph, or generate one portrait that you have permission to publish. Use a near-frontal, chest-up view with a relaxed expression and both eyes visible. For a character that can react to a cheek pull, leave one cheek exposed and keep hands and loose hair clear of that cheek.
2. Pick one image as the master reference. Keep a copy before removing the background. Record the face shape, hair and loose strands, skin tone, makeup, clothing, accessories, camera angle, and lighting. Reuse this image and description for every expression edit.
3. Remove the background and export a 1254 × 1254 WebP with transparency. Leave space around the head so stray hairs survive the cutout. Inspect the edges on both light and dark backgrounds.
4. Save the WebP in `public/portrait/`. In [`src/content/portfolio.ts`](src/content/portfolio.ts), set `profile.portrait.src` to a path such as `portrait/my-character.webp`, update the alt text, and set `animate` to `false` to verify the static portrait first.

If you're using an image editor with reference-image generation, attach the master image for every edit. For example:

> Keep the same person, head position, framing, lighting, brows, loose strands, and accessories as the supplied reference. Change only the eyelids to a half blink.

### Animate a custom character

The sample animation is calibrated to the included portrait. Build a matching set of assets and update the face coordinates before enabling `profile.portrait.animate` for a new character.

| File | What to prepare |
| --- | --- |
| `profile.portrait.src` (defaults to `portrait/rest.webp`) | The master transparent portrait in its resting expression |
| `public/portrait/half-blink.webp` and `blink.webp` | Full-size copies with the eyes half closed and fully closed, respectively |
| `public/portrait/without-drop.webp` | A full-size copy with the swinging earring drop removed and the area behind it restored. For a character without a swinging accessory, remove the jewelry compositing and its interaction from the renderer and engine. |
| `public/portrait/poses/*.webp` | Cropped gaze, reaction, mood, action, and smile poses. Use the registered sheet names and tile positions in `src/portrait/poses.js`. |

Keep the full-size variants on the same 1254 × 1254 canvas. Overlay each variant on the reference at half opacity and line up the brows, hairline, face outline, and accessories before exporting. Reuse the original hair and brows where possible. For the cheek-pull pose, the renderer uses the scrunch tile around the eyes and lower face, so the original brows and loose strands can carry through the transition.

| Change | Where to edit |
| --- | --- |
| Blink timing, reaction duration, and click or hover regions | [`src/portrait/engine.js`](src/portrait/engine.js) |
| Expression artwork and tile registration | [`public/portrait/poses/`](public/portrait/poses/) and [`src/portrait/poses.js`](src/portrait/poses.js) |
| Face masks, moving pupils, and earring pivot | [`src/portrait/art.js`](src/portrait/art.js) |
| Cheek grip, warp, and spring | [`src/portrait/cheek.js`](src/portrait/cheek.js) |
| Opening eyelid animation and camera | [`src/portrait/reveal.js`](src/portrait/reveal.js) |

The included sheets are 1536 × 1024 WebPs with three columns and two rows of 512 × 512 tiles. In `art.js`, each tile is drawn into the face crop (`[427, 368, 891, 832]` in the sample). Adjust that crop and the masks to your character. In `poses.js`, register the poses with a zero-based tile index counted left to right, top to bottom, a Canvas 2D affine transform, and RGB offsets. Keep the existing indices when replacing individual tiles.

Enable animation and check the opening reveal, blinks, and cheek pull at both desktop and mobile sizes. If a brow or curl appears twice, check the alignment and mask at that edge. The configured static portrait stays visible until the artwork loads and is also used for reduced motion. Browsers without WebGL can still play the canvas expressions.

### Add a project

Add a cover image to `public/projects/` and append an entry to the `projects` array. Give it a unique `id` and use a short `name` for the gallery navigation. Cover images fill their panels, so keep the main subject away from the edges to allow for cropping at different screen sizes.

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

Set `isConcept: true` for concept work. To attach a prototype, add its ID to `DemoId` and connect it in [`ProjectDemo.tsx`](src/components/ProjectDemo.tsx). The sample prototypes use local browser state. An empty `projects` array hides the gallery and its navigation links. Reduced motion and short viewports use a vertical list.

### Set up contact

Copy `.env.example` to `.env.local`, set `VITE_CONTACT_EMAIL` to a public inbox, and restart the dev server or rebuild. Fold & send opens a draft in the visitor’s email app. With a blank address, visitors can still write and copy a letter. The form offers a download when clipboard access fails. The demos and form run entirely in the browser.

## Directory map

```text
public/
  portrait/        Portrait artwork and animation sheets
  projects/        Project cover images
src/
  components/      Hero, gallery, case studies, contact form, and page layout
  content/         Editable profile and project data
  portrait/        Input, pose timing, canvas rendering, cheek warp, and reveal
  styles/          Global, hero, and portfolio styles
  main.tsx         React entry point
index.html         Page metadata and app shell
```

## Verify the production build

```sh
npm run build
npm run preview
```

Open the preview URL and check the following before publishing.

- Let the portrait reveal finish, then move the pointer around to check eye tracking. Leave the portrait alone and verify that it stays in its resting pose between blinks.
- Try clicks or taps on the forehead, eyes, cheeks, mouth, chin, and earring. Check that a tap on the nose causes no reaction. Hold on a reactive facial feature for a blink and drag the exposed cheek to check its recoil. Hover or keyboard-focus the hero contact link to check the smile.
- Browse the projects with the index buttons, open and close each case study, and run the two sample prototypes. Check the gallery on desktop and mobile.
- Submit a sample letter and test Copy letter and Edit letter. Enable reduced motion and verify the static portrait, vertical gallery, and instant letter result.

The production build is in `dist/`. Deploy that directory to a static host. Its relative asset paths also support hosting under a repository path on GitHub Pages.

## Push to GitHub

Before publishing, review the profile, project copy, and contact address. If you want others to reuse your version, choose a license for the code and artwork you have permission to share.

Check the destination with `git remote -v`. If the checkout has no remote, create an empty GitHub repository and add its URL.

```sh
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
```

Commit any local edits, then push your current branch.

```sh
git push -u origin HEAD
```
