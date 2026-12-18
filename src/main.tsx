import { createRoot } from "react-dom/client";
import "./styles/global.css";
import { Hero } from "./components/Hero";
import { Portfolio } from "./components/Portfolio";

createRoot(document.getElementById("root")!).render(
  <main id="top">
    <Hero />
    <Portfolio />
  </main>,
);
