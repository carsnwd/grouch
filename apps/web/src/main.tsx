import React from "react";
import { createRoot } from "react-dom/client";
import "@blueprintjs/core/lib/css/blueprint.css";
import "@blueprintjs/select/lib/css/blueprint-select.css";
import "./styles/layout.css";
import "./pages/films/films.css";
import "./pages/festivals/festivals.css";
import "./styles/theme.css";
import App from "./App";
import { confidenceSource, services } from "./di/services";
import { ServicesProvider } from "./di/ServicesProvider";

createRoot(document.getElementById("root")!).render(
  <ServicesProvider services={services} confidenceSource={confidenceSource}>
    <App />
  </ServicesProvider>,
);
