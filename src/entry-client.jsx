import { createRoot, hydrateRoot } from "react-dom/client";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/open-sans/400.css";
import "@fontsource/open-sans/600.css";
import "@fontsource/open-sans/700.css";
import "./styles/site.css";
import "./styles/funnel.css";
import App from "./App.jsx";
import { matchRoute } from "./routes.jsx";

const container = document.getElementById("root");
const app = <App route={matchRoute(window.location.pathname)} />;

// Pages are prerendered to HTML at build time; in `vite dev` the root starts empty.
if (container.hasChildNodes()) hydrateRoot(container, app);
else createRoot(container).render(app);
