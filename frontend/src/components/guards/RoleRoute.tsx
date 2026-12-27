import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import type { UserRole } from "../../types/api";

export function RoleRoute({ allow, children }: { allow: UserRole[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="space-y-4 py-4">
        <div className="h-8 w-48 animate-pulse rounded-md bg-zinc-200/70" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-white border border-zinc-200/80" />
          ))}
        </div>
        <div className="h-56 animate-pulse rounded-xl bg-white border border-zinc-200/80" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!allow.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
