import "./index.css";
import { startAnswerPage } from "@urahn/ui/answer";

// The page a relative opens from a question sheet link. It loads no
// project, no database and counts no visit: see `views/memories` in the UI.
const container = document.querySelector("#root");
if (!container) {
  throw new Error("Missing #root element.");
}
await startAnswerPage(container);
