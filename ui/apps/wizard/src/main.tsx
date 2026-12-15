import React from "react";
import ReactDOM from "react-dom/client";
import { AuthProvider } from "./auth/AuthContext.tsx";
import { App } from "./main/App.tsx";

function main(): void {
  const root = document.getElementById("root");
  if (!root) {
    throw new Error("Root element not found.");
  }

  root.style.height = "inherit";
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <AuthProvider>
        <App />
      </AuthProvider>
    </React.StrictMode>,
  );
}

main();
