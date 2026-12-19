import React from "react";
import { createRoot } from "react-dom/client";
import "@blueprintjs/core/lib/css/blueprint.css";
import "./styles/layout.css";
import "./features/films/films.css";
import "./features/festivals/festivals.css";
import "./styles/theme.css";
import App from "./App";
import { ServicesProvider } from "./di/ServicesProvider";
import { services } from "./di/services";

createRoot(document.getElementById("root")!).render(
  <ServicesProvider services={services}>
    <App />
  </ServicesProvider>,
);
