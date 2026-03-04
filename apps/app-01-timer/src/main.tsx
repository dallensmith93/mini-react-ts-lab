import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

function App() {
  return <main>app-01-timer</main>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
