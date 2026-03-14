"use client";

import { useAuth } from "@/context/AuthContext";
import PrivateRoute from "@/components/PrivateRoute";
import AppShell from "@/components/AppShell";
import { Typography, Paper } from "@mui/material";

export default function DashboardPage() {
  return (
    <PrivateRoute>
      <AppShell>
        <DashboardContent />
      </AppShell>
    </PrivateRoute>
  );
}

function DashboardContent() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        Welcome, {user.role === "OPS" ? "Operations" : "Finance"} User
      </Typography>
      <Typography color="text.secondary">
        You are logged in as <strong>{user.email}</strong> with role{" "}
        <strong>{user.role}</strong>.
      </Typography>
    </Paper>
  );
}
