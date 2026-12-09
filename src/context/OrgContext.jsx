import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";

const OrgContext = createContext(null);

// The organization's own departments, categories and priorities (step 4)
export function OrgProvider({ children }) {
  const { currentUser } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [priorities, setPriorities] = useState([]);

  const inOrg = Boolean(currentUser?.organizationId);

  const refreshOrg = useCallback(async () => {
    if (!inOrg) {
      setDepartments([]); setCategories([]); setPriorities([]);
      return;
    }
    const data = await api("/settings/context");
    setDepartments(data.departments || []);
    setCategories(data.categories || []);
    setPriorities(data.priorities || []);
  }, [inOrg]);

  useEffect(() => {
    refreshOrg().catch(() => {});
  }, [refreshOrg, currentUser?.id]);

  return (
    <OrgContext.Provider value={{ departments, categories, priorities, refreshOrg }}>
      {children}
    </OrgContext.Provider>
  );
}

export const useOrg = () => useContext(OrgContext);
