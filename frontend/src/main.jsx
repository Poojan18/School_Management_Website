import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// ✅ THIS LINE IS CRITICAL
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
