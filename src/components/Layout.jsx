import { useAuth } from "../context/AuthContext";
import { useTickets } from "../context/TicketContext";
import { BrandMark } from "./AuthShell";
import "../styles/Layout.css";
import "../styles/Admin.css";
import { LayoutDashboard, Inbox, Ticket, UserCheck, SquarePen, Users, Settings, BarChart3, Plug, LogOut, UsersRound } from "lucide-react";

// Navigation depends on the user's role and which modules their organization has
function navItemsFor(user, tickets, hasModule) {
  const openCount = tickets.filter((t) => t.status === "Open").length;
  if (user.role === "requester") {
    return [
      { id: "dashboard", icon: LayoutDashboard, label: "Home" },
      { id: "my-tickets", icon: Ticket, label: "My tickets", badge: tickets.filter((t) => t.requesterId === user.id && t.status === "Open").length },
      { id: "new-ticket", icon: SquarePen, label: "New ticket" },
    ];
  }
  if (user.role === "agent") {
    return [
      { id: "dashboard", icon: LayoutDashboard, label: "Home" },
      { id: "all-tickets", icon: Inbox, label: "Queue", badge: openCount },
      { id: "my-assigned", icon: UserCheck, label: "Assigned to me" },
      { id: "new-ticket", icon: SquarePen, label: "New ticket" },
    ];
  }
  return [
    { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { id: "all-tickets", icon: Inbox, label: "All tickets", badge: openCount },
    { id: "agents", icon: UsersRound, label: "Agents" },
    { id: "users", icon: Users, label: "People", section: "Manage" },
    { id: "settings", icon: Settings, label: "Settings" },
    ...(hasModule("reports") ? [{ id: "reports", icon: BarChart3, label: "Reports", section: "Modules" }] : []),
    ...(hasModule("integrations") ? [{ id: "integrations", icon: Plug, label: "Integrations", section: hasModule("reports") ? undefined : "Modules" }] : []),
  ];
}

export default function Layout({ children, activePage, onNavigate, topbarTitle }) {
  const { currentUser, organization, hasModule, logout } = useAuth();
  const { tickets } = useTickets();
  const navItems = navItemsFor(currentUser, tickets, hasModule);

  return (
    <div className="layout-root">
      <aside className="sidebar">
        <BrandMark organization={organization} size="sidebar" />

        <div className="sidebar-user">
          <div className="sidebar-avatar">{currentUser.avatar}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{currentUser.name}</div>
            <div className="sidebar-user-role">{currentUser.departmentName || currentUser.role}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
                    {navItems.map((item) => (
            <div key={item.id}>
              {item.section && <div className="sidebar-section-label" style={{ marginTop: 14 }}>{item.section}</div>}
              <button className={`sidebar-nav-item ${activePage === item.id ? "active" : ""}`} onClick={() => onNavigate(item.id)}>
                <span className="nav-icon"><item.icon size={19} strokeWidth={2.1} /></span>
                {item.label}
                {item.badge > 0 && <span className="sidebar-nav-badge">{item.badge}</span>}
              </button>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-logout-btn" onClick={logout}><LogOut size={18} strokeWidth={2.1} /><span>Sign out</span></button>
        </div>
      </aside>

      <div className="layout-main">
        <div className="main-topbar">
          <div className="topbar-title">{topbarTitle}</div>
          <div className="topbar-actions">
            {new Date().toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })}
          </div>
        </div>
        <div className="main-content">{children}</div>
      </div>
    </div>
  );
}
