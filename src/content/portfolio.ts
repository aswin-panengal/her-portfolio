// Start here when adapting the template. Image paths are relative to public/.
export const profile = {
  name: "Pooja",
  wordmark: "pooja",
  role: "UI designer & front-end developer",
  heroIntro: "I design thoughtful interfaces and bring them to life in code.",
  portrait: {
    src: "portrait/rest.webp",
    alt: "Pooja rests her cheek on her hand, with a curly updo, a small bindi, gold jhumkas, and a burgundy floral kurta",
    // The motion and face coordinates are calibrated to the included portrait.
    // Set this to false when switching to your own image.
    animate: true,
  },
  about: {
    firstLine: "I work in",
    emphasis: "type",
    secondLine: "and code.",
    bio: "I design and build websites and interfaces. I start with what people need to find or do, then shape the typography, layout, and motion around it. I build in React and test the details on small screens and with a keyboard.",
  },
  workIntro: "Three concept projects, each with a prototype you can try.",
  contact: {
    heading: "What are you",
    emphasis: "working on?",
    projectTypes: ["New website", "Product or app interface", "Design system", "Something else"],
  },
};

export const contactEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim();

export type DemoId = "monsoon" | "kindred" | "stillwater";

export type Project = {
  id: string;
  name: string;
  title: string;
  category: string;
  image: {
    src: string;
    alt: string;
    background: string;
    framed?: boolean;
  };
  summary: string;
  challenge: string;
  approach: string;
  scope: string;
  demo?: DemoId;
  isConcept?: boolean;
};

// The array order is the order visitors see in the gallery.
export const projects: Project[] = [
  {
    id: "monsoon",
    name: "Monsoon",
    title: "Monsoon Coffee Roasters",
    category: "E-commerce",
    image: {
      src: "projects/monsoon.webp",
      alt: "A burgundy bag of Monsoon coffee next to a ceramic cup on a sunlit counter",
      background: "#6b3e40",
      framed: true,
    },
    isConcept: true,
    demo: "monsoon",
    summary: "An online coffee shop that helps customers choose a roast and grind for the way they brew at home.",
    challenge: "How can first-time buyers choose a coffee and grind size without knowing roaster terminology?",
    approach: "Put tasting notes, roast level, and brewing guidance next to the purchase controls. Use a consistent product layout so shoppers can compare bags easily.",
    scope: "Storefront, product detail page, responsive component system",
  },
  {
    id: "kindred",
    name: "Kindred",
    title: "Kindred Workshops",
    category: "Mobile booking",
    image: {
      src: "projects/kindred.webp",
      alt: "A potter shaping clay on a wheel in a ceramics studio",
      background: "#484b33",
      framed: true,
    },
    isConcept: true,
    demo: "kindred",
    summary: "A mobile booking flow for small, in-person classes run by independent studios.",
    challenge: "How can beginners find the right workshop when schedules, skill levels, and material costs vary?",
    approach: "Show skill level, duration, and what’s included before asking people to select a session. Keep the time and total cost visible through checkout.",
    scope: "Workshop discovery, class details, session selection, checkout flow",
  },
  {
    id: "stillwater",
    name: "Stillwater",
    title: "Stillwater Guesthouse",
    category: "Hospitality",
    image: {
      src: "projects/stillwater.webp",
      alt: "A guesthouse framed by palms on the Kerala backwaters",
      background: "#49503a",
    },
    isConcept: true,
    demo: "stillwater",
    summary: "A direct booking site for a small guesthouse on the Kerala backwaters.",
    challenge: "How can guests compare rooms and check whether their dates work from the landing page?",
    approach: "Present room types, capacity, and rates side by side. Keep dates and guest count together in the booking panel.",
    scope: "Responsive landing page, room comparison, availability prototype",
  },
];
