import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"
import { Logo } from "./components/logo"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div className="f-titlebar" aria-hidden="true"><Logo markOnly /><span>Fonte</span></div>
    <App />
  </StrictMode>
)
