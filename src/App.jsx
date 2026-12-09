import { useState } from "react";
import { Plus } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import { useTickets } from "./context/TicketContext";
import { inviteTokenFromPath } from "./lib/tenant";

import Login from "./components/Login";
import AcceptInvite from "./components/AcceptInvite";
import PlatformConsole from "./components/PlatformConsole";
import Layout from "./components/Layout";
import AdminDashboard from "./components/AdminDashboard";
import AgentDashboard from "./components/AgentDashboard";
import RequesterDashboard from "./components/RequesterDashboard";
import TicketList from "./components/TicketList";
import TicketDetail from "./components/TicketDetail";
import NewTicketModal from "./components/NewTicketModal";
import AgentsPage from "./components/AgentsPage";
import UsersPage from "./components/UsersPage";
import SettingsPage from "./components/SettingsPage";
import ReportsPage from "./components/ReportsPage";
import IntegrationsPage from "./components/IntegrationsPage";

const TITLES = {
  "my-tickets": "My tickets",
  "all-tickets": "Tickets",
  "my-assigned": "Assigned to me",
  agents: "Agents",
  users: "People",
  settings: "Settings",
  reports: "Reports",
  integrations: "Integrations",
};

function OrgApp() {
  const { currentUser, hasModule } = useAuth();
  const { tickets } = useTickets();
  const [page, setPage] = useState("dashboard");
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [showNewTicket, setShowNewTicket] = useState(false);

  const isAdmin = currentUser.role === "admin";
  const isStaff = isAdmin || currentUser.role === "agent";

  const navigate = (p) => {
    setSelectedTicketId(null);
    if (p === "new-ticket") {
      setShowNewTicket(true);
      setPage("my-tickets");
    } else {
      setPage(p);
    }
  };

  const selectTicket = (id) => setSelectedTicketId(id);
  const myTickets = tickets.filter((t) => t.requesterId === currentUser.id);
  const myAssigned = tickets.filter((t) => t.assignedAgentId === currentUser.id);

  const title = selectedTicketId ? "Ticket"
    : page === "dashboard" ? "Dashboard"
      : TITLES[page] || "Support";

  const renderContent = () => {
    if (selectedTicketId) return <TicketDetail ticketId={selectedTicketId} onBack={() => setSelectedTicketId(null)} />;
    if (page === "dashboard") {
      if (isAdmin) return <AdminDashboard onSelectTicket={selectTicket} onNavigate={navigate} />;
      if (currentUser.role === "agent") return <AgentDashboard onSelectTicket={selectTicket} />;
      return <RequesterDashboard onSelectTicket={selectTicket} onNewTicket={() => setShowNewTicket(true)} />;
    }
    if (page === "my-tickets") return (
      <TicketList tickets={myTickets} onSelect={selectTicket} title="My tickets" subtitle={`${myTickets.length} ${myTickets.length === 1 ? "request" : "requests"} you raised`}
        headerAction={<button className="btn-primary" onClick={() => setShowNewTicket(true)}><Plus size={17} strokeWidth={2.6} />New ticket</button>} />
    );
    if (page === "all-tickets" && isStaff) return (
      <TicketList tickets={tickets} onSelect={selectTicket} title={isAdmin ? "All tickets" : "Queue"}
        subtitle={isAdmin ? `${tickets.length} tickets in your organization` : "Your tickets plus unassigned tickets for your department"} />
    );
    if (page === "my-assigned" && isStaff) return (
      <TicketList tickets={myAssigned} onSelect={selectTicket} title="Assigned to me" subtitle={`${myAssigned.length} ${myAssigned.length === 1 ? "ticket" : "tickets"} you own`} />
    );
    if (isAdmin) {
      if (page === "agents") return <AgentsPage onSelectTicket={selectTicket} />;
      if (page === "users") return <UsersPage />;
      if (page === "settings") return <SettingsPage />;
      if (page === "reports" && hasModule("reports")) return <ReportsPage />;
      if (page === "integrations" && hasModule("integrations")) return <IntegrationsPage />;
    }
    return null;
  };

  return (
    <>
      <Layout activePage={selectedTicketId ? null : page} onNavigate={navigate} topbarTitle={title}>
        {renderContent()}
      </Layout>
      {showNewTicket && (
        <NewTicketModal onClose={() => setShowNewTicket(false)} onCreated={(ticket) => { setPage("my-tickets"); selectTicket(ticket.id); }} />
      )}
    </>
  );
}

export default function App() {
  const { currentUser, authLoading } = useAuth();
  const [inviteToken, setInviteToken] = useState(inviteTokenFromPath);

  const leaveInvite = () => {
    window.history.replaceState(null, "", "/");
    setInviteToken(null);
  };

  if (inviteToken) return <AcceptInvite token={inviteToken} onDone={leaveInvite} />;
  if (authLoading) return <div className="auth-loading">Loading…</div>;
  if (!currentUser) return <Login />;
  if (currentUser.role === "super_admin") return <PlatformConsole />;
  // Keyed by user so a different sign-in always starts on a fresh dashboard
  return <OrgApp key={`${currentUser.id}-${currentUser.role}`} />;
}
