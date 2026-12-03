"use client";
import { createContext, useContext } from "react";
const TenantContext = createContext("anonymous");
export function TenantProvider({
  organizationId,
  role,
  children,
}: {
  organizationId: string;
  role: string;
  children: React.ReactNode;
}) {
  return (
    <TenantContext.Provider value={`${organizationId}:${role}`}>
      {children}
    </TenantContext.Provider>
  );
}
export function useTenantScope() {
  return useContext(TenantContext);
}
