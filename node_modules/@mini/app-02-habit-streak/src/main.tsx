import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

function App() {
  return <main>app-02-habit-streak</main>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
