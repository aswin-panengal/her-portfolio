// Start here when adapting the template. Image paths are relative to public/.
export const profile = {
  name: "Pooja",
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
  contact: {
    heading: "Have a project",
    emphasis: "in mind?",
    projectTypes: ["New website", "Product or app interface", "Design system", "Something else"],
  },
};

export const contactEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim();

export type DemoId = "monsoon" | "kindred";

export type Project = {
  id: string;
  name: string;
  title: string;
  category: string;
  image: {
    src: string;
    alt: string;
    background: string;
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
      alt: "Handmade bowls and a green glazed cup on an oak workbench in a ceramics studio",
      background: "#484b33",
    },
    isConcept: true,
    demo: "kindred",
    summary: "A mobile booking flow for small, in-person classes run by independent studios.",
    challenge: "How can beginners find the right workshop when schedules, skill levels, and material costs vary?",
    approach: "Show skill level, duration, and what’s included before asking people to select a session. Keep the time and total cost visible through checkout.",
    scope: "Workshop discovery, class details, session selection, checkout flow",
  },
  {
    id: "low-tide",
    name: "Low Tide",
    title: "Low Tide Records",
    category: "Online record shop",
    image: {
      src: "projects/low-tide.webp",
      alt: "A slate-blue record sleeve and black vinyl beside a wooden record crate",
      background: "#354757",
    },
    isConcept: true,
    summary: "A shop for digging through used records by genre, pressing, and condition.",
    challenge: "How can a buyer tell two pressings apart and understand their condition before ordering?",
    approach: "List the pressing year and catalogue number next to a plain-language condition grade. Give each record its own photos so buyers can judge the sleeve and vinyl separately.",
    scope: "Catalogue, search and filters, release pages, product photography direction",
  },
  {
    id: "relay",
    name: "Relay",
    title: "Relay Bicycle Supply",
    category: "E-commerce",
    image: {
      src: "projects/relay.webp",
      alt: "An olive canvas handlebar bag and small bike light mounted on a cream bicycle",
      background: "#465047",
    },
    isConcept: true,
    summary: "A commuter bike shop that helps riders find bags and lights that fit the bike they already own.",
    challenge: "How can someone check clearance and mounting fit before buying an accessory online?",
    approach: "Show mounting dimensions next to photos of the installed gear. Let shoppers browse by attachment point, then compare capacity and clearance before checkout.",
    scope: "Storefront, fit guide, product comparison, responsive product pages",
  },
];
