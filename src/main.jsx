import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/global.css";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { OrgProvider } from "./context/OrgContext";
import { TicketProvider } from "./context/TicketContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <OrgProvider>
        <TicketProvider>
          <App />
        </TicketProvider>
      </OrgProvider>
    </AuthProvider>
  </StrictMode>
);
