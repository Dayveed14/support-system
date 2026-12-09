import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";

const TicketContext = createContext(null);

export function TicketProvider({ children }) {
  const { currentUser } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [ticketsError, setTicketsError] = useState("");
  const [agents, setAgents] = useState([]);

  const inOrg = Boolean(currentUser?.organizationId);
  const isStaff = ["admin", "agent"].includes(currentUser?.role);

  const refreshTickets = useCallback(async () => {
    if (!inOrg) {
      setTickets([]);
      setAgents([]);
      return;
    }
    setTicketsLoading(true);
    setTicketsError("");
    try {
      const data = await api("/tickets");
      setTickets(data.tickets || []);
      setAgents(isStaff ? (await api("/tickets/agents")).agents || [] : []);
    } catch (error) {
      setTicketsError(error.message);
      setTickets([]);
    } finally {
      setTicketsLoading(false);
    }
  }, [inOrg, isStaff]);

  useEffect(() => {
    refreshTickets();
  }, [refreshTickets, currentUser?.id]);

  // Replace one ticket in the list with the server's latest copy
  const upsert = (ticket) => setTickets((previous) => {
    const rest = previous.filter((item) => item.dbId !== ticket.dbId);
    return [ticket, ...rest];
  });

  const reload = async (ticket) => {
    try {
      upsert((await api(`/tickets/${ticket.dbId}`)).ticket);
    } catch (error) {
      // An agent who hands a ticket back may no longer see it
      if (error.status === 404) setTickets((previous) => previous.filter((item) => item.dbId !== ticket.dbId));
      else throw error;
    }
  };

  const createTicket = async (data) => {
    const { ticket } = await api("/tickets", { method: "POST", body: data });
    upsert(ticket);
    return ticket;
  };

  const replyToTicket = async (ticket, message, isInternal = false) => {
    await api(`/tickets/${ticket.dbId}/replies`, { method: "POST", body: { message, isInternal } });
    await reload(ticket);
  };

  const updateTicketStatus = async (ticket, status) => {
    upsert((await api(`/tickets/${ticket.dbId}/status`, { method: "PATCH", body: { status } })).ticket);
  };

  const assignTicket = async (ticket, agentId) => {
    upsert((await api(`/tickets/${ticket.dbId}/assignment`, { method: "PATCH", body: { agentId: agentId ? Number(agentId) : null } })).ticket);
  };

  const getTicketById = (id) => tickets.find((ticket) => ticket.id === id);

  return (
    <TicketContext.Provider value={{
      tickets, ticketsLoading, ticketsError, refreshTickets, createTicket,
      replyToTicket, updateTicketStatus, assignTicket, getTicketById, agents,
    }}>
      {children}
    </TicketContext.Provider>
  );
}

export const useTickets = () => useContext(TicketContext);
