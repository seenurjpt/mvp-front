"use client";

import { useAuth } from "@/context/AuthContext";
import PrivateRoute from "@/components/PrivateRoute";
import AppShell from "@/components/AppShell";
import { useEffect, useState, useCallback, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Typography,
  Button,
  Chip,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SendIcon from "@mui/icons-material/Send";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface Payout {
  _id: string;
  vendor_id: { _id: string; name: string } | null;
  amount: number;
  mode: string;
  status: string;
  created_by: { email: string } | null;
  createdAt: string;
}

interface Vendor {
  _id: string;
  name: string;
}

const STATUS_COLOR: Record<string, "default" | "info" | "warning" | "success" | "error"> = {
  Draft: "default",
  Submitted: "info",
  Approved: "success",
  Rejected: "error",
};

export default function PayoutsPage() {
  return (
    <PrivateRoute>
      <AppShell>
        <PayoutsContent />
      </AppShell>
    </PrivateRoute>
  );
}

function PayoutsContent() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [vendorFilter, setVendorFilter] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Reject dialog state
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Create payout dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ vendor_id: "", amount: "", mode: "UPI", note: "" });
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  const fetchPayouts = useCallback(async () => {
    if (!user || !token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (vendorFilter) params.set("vendor_id", vendorFilter);

      const res = await fetch(`${API_URL}/api/payouts?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch payouts");
      setPayouts(await res.json());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load payouts");
    } finally {
      setLoading(false);
    }
  }, [user, token, statusFilter, vendorFilter]);

  useEffect(() => {
    if (!user || !token) return;

    const fetchVendors = async () => {
      try {
        const res = await fetch(`${API_URL}/api/vendors`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          setVendors(await res.json());
        }
      } catch {
        // silently fail — vendors dropdown just won't populate for FINANCE
      }
    };

    if (user.role === "OPS") fetchVendors();
  }, [user, token]);

  useEffect(() => {
    fetchPayouts();
  }, [fetchPayouts]);

  const handleAction = async (payoutId: string, action: string, body?: object) => {
    setActionLoading(payoutId);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/payouts/${payoutId}/${action}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || `Failed to ${action}`);
      }
      const actionLabels: Record<string, string> = { submit: "Payout submitted", approve: "Payout approved", reject: "Payout rejected" };
      toast.success(actionLabels[action] || `Payout ${action} successful`);
      setRejectTarget(null);
      setRejectReason("");
      await fetchPayouts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Failed to ${action}`;
      setError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreateOpen = () => {
    setCreateForm({ vendor_id: "", amount: "", mode: "UPI", note: "" });
    setCreateError("");
    setCreateOpen(true);
  };

  const handleCreateClose = () => {
    if (!creating) setCreateOpen(false);
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError("");
    setCreating(true);
    try {
      const res = await fetch(`${API_URL}/api/payouts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vendor_id: createForm.vendor_id,
          amount: Number(createForm.amount),
          mode: createForm.mode,
          note: createForm.note,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to create payout");
      }
      setCreateOpen(false);
      toast.success("Payout created successfully");
      await fetchPayouts();
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : "Failed to create payout");
    } finally {
      setCreating(false);
    }
  };

  if (!user) return null;

  return (
    <>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" fontWeight="bold">
          Payouts
        </Typography>
        {user.role === "OPS" && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreateOpen}>
            Create Payout
          </Button>
        )}
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2, display: "flex", gap: 2, flexWrap: "wrap" }}>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={statusFilter}
            label="Status"
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="Draft">Draft</MenuItem>
            <MenuItem value="Submitted">Submitted</MenuItem>
            <MenuItem value="Approved">Approved</MenuItem>
            <MenuItem value="Rejected">Rejected</MenuItem>
          </Select>
        </FormControl>

        {user.role === "OPS" && vendors.length > 0 && (
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Vendor</InputLabel>
            <Select
              value={vendorFilter}
              label="Vendor"
              onChange={(e) => setVendorFilter(e.target.value)}
            >
              <MenuItem value="">All</MenuItem>
              {vendors.map((v) => (
                <MenuItem key={v._id} value={v._id}>
                  {v.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      ) : payouts.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography color="text.secondary">No payouts found.</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Vendor</strong></TableCell>
                <TableCell><strong>Amount</strong></TableCell>
                <TableCell><strong>Mode</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>Created By</strong></TableCell>
                <TableCell><strong>Date</strong></TableCell>
                <TableCell align="right"><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {payouts.map((p) => {
                const isActioning = actionLoading === p._id;
                const canSubmit = user.role === "OPS" && p.status === "Draft";
                const canApprove = user.role === "FINANCE" && p.status === "Submitted";
                const canReject = user.role === "FINANCE" && p.status === "Submitted";

                return (
                  <TableRow key={p._id} hover>
                    <TableCell>{p.vendor_id?.name || "—"}</TableCell>
                    <TableCell>₹{p.amount.toLocaleString("en-IN")}</TableCell>
                    <TableCell>{p.mode}</TableCell>
                    <TableCell>
                      <Chip
                        label={p.status}
                        color={STATUS_COLOR[p.status] || "default"}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{p.created_by?.email || "—"}</TableCell>
                    <TableCell>
                      {new Date(p.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell align="right">
                      <Box display="flex" gap={1} justifyContent="flex-end" flexWrap="wrap">
                        {canSubmit && (
                          <Button
                            size="small"
                            variant="contained"
                            color="primary"
                            startIcon={isActioning ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
                            disabled={!!actionLoading}
                            onClick={() => handleAction(p._id, "submit")}
                          >
                            Submit
                          </Button>
                        )}
                        {canApprove && (
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            startIcon={isActioning ? <CircularProgress size={16} color="inherit" /> : <CheckCircleIcon />}
                            disabled={!!actionLoading}
                            onClick={() => handleAction(p._id, "approve")}
                          >
                            Approve
                          </Button>
                        )}
                        {canReject && (
                          <Button
                            size="small"
                            variant="contained"
                            color="error"
                            startIcon={<CancelIcon />}
                            disabled={!!actionLoading}
                            onClick={() => setRejectTarget(p._id)}
                          >
                            Reject
                          </Button>
                        )}
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<VisibilityIcon />}
                          onClick={() => router.push(`/payouts/${p._id}`)}
                        >
                          View
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Reject dialog */}
      <Dialog open={!!rejectTarget} onClose={() => setRejectTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Reject Payout</DialogTitle>
        <DialogContent>
          <TextField
            label="Reason for rejection"
            required
            fullWidth
            multiline
            rows={3}
            margin="normal"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectTarget(null)} disabled={!!actionLoading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={!!actionLoading || !rejectReason.trim()}
            onClick={() => rejectTarget && handleAction(rejectTarget, "reject", { decision_reason: rejectReason })}
          >
            {actionLoading ? <CircularProgress size={20} color="inherit" /> : "Reject"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Payout Dialog */}
      <Dialog open={createOpen} onClose={handleCreateClose} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleCreateSubmit}>
          <DialogTitle>Create Payout</DialogTitle>
          <DialogContent>
            {createError && (
              <Alert severity="error" sx={{ mb: 1 }}>
                {createError}
              </Alert>
            )}
            <FormControl fullWidth margin="normal" required>
              <InputLabel>Vendor</InputLabel>
              <Select
                value={createForm.vendor_id}
                label="Vendor"
                onChange={(e) => setCreateForm((f) => ({ ...f, vendor_id: e.target.value }))}
              >
                {vendors.map((v) => (
                  <MenuItem key={v._id} value={v._id}>
                    {v.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Amount (₹)"
              type="number"
              required
              fullWidth
              margin="normal"
              value={createForm.amount}
              onChange={(e) => setCreateForm((f) => ({ ...f, amount: e.target.value }))}
              inputProps={{ min: 0.01, step: 0.01 }}
            />
            <FormControl fullWidth margin="normal" required>
              <InputLabel>Mode</InputLabel>
              <Select
                value={createForm.mode}
                label="Mode"
                onChange={(e) => setCreateForm((f) => ({ ...f, mode: e.target.value }))}
              >
                <MenuItem value="UPI">UPI</MenuItem>
                <MenuItem value="IMPS">IMPS</MenuItem>
                <MenuItem value="NEFT">NEFT</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Note (optional)"
              fullWidth
              margin="normal"
              multiline
              rows={3}
              value={createForm.note}
              onChange={(e) => setCreateForm((f) => ({ ...f, note: e.target.value }))}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={handleCreateClose} disabled={creating}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={creating} sx={{ minWidth: 140 }}>
              {creating ? <CircularProgress size={22} color="inherit" /> : "Create Payout"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </>
  );
}
