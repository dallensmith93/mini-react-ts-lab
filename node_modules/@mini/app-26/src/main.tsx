import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

function App() {
  return <main>app-26</main>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
