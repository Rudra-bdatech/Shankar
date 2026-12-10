/**
 * Browser entry, loaded only on the training-funnel pages: hydrates each React island in the prerendered HTML.
 * All other pages run the original theme scripts and need no React in the browser.
 */
import { hydrateRoot } from "react-dom/client";
import "./styles/funnel.css";
import FreeTraining from "./funnel/FreeTraining.jsx";
import ThankYou from "./funnel/ThankYou.jsx";

const ISLANDS = { "free-training": FreeTraining, "thank-you": ThankYou };

for (const el of document.querySelectorAll("[data-island]")) {
  const Island = ISLANDS[el.dataset.island];
  if (Island) hydrateRoot(el, <Island />);
}
