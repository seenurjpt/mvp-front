"use client";

import { useAuth } from "@/context/AuthContext";
import PrivateRoute from "@/components/PrivateRoute";
import AppShell from "@/components/AppShell";
import { useEffect, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  Typography,
  Button,
  Chip,
  Box,
  Paper,
  Grid,
  CircularProgress,
  Alert,
  Divider,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  timelineItemClasses,
} from "@mui/lab";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SendIcon from "@mui/icons-material/Send";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import PublishIcon from "@mui/icons-material/Publish";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface PayoutDetail {
  _id: string;
  vendor_id: { _id: string; name: string; upi_id: string; bank_account: string; ifsc: string } | null;
  amount: number;
  mode: string;
  note: string;
  status: string;
  decision_reason: string;
  created_by: { email: string } | null;
  createdAt: string;
  updatedAt: string;
}

interface AuditEntry {
  _id: string;
  action: string;
  performed_by: { email: string; role: string } | null;
  createdAt: string;
}

const STATUS_COLOR: Record<string, "default" | "info" | "warning" | "success" | "error"> = {
  Draft: "default",
  Submitted: "info",
  Approved: "success",
  Rejected: "error",
};

const AUDIT_ICON: Record<string, React.ReactNode> = {
  CREATED: <AddCircleIcon />,
  SUBMITTED: <PublishIcon />,
  APPROVED: <CheckCircleIcon />,
  REJECTED: <CancelIcon />,
};

const AUDIT_DOT_COLOR: Record<string, "grey" | "primary" | "success" | "error"> = {
  CREATED: "grey",
  SUBMITTED: "primary",
  APPROVED: "success",
  REJECTED: "error",
};

const AUDIT_CHIP_COLOR: Record<string, "default" | "primary" | "success" | "error"> = {
  CREATED: "default",
  SUBMITTED: "primary",
  APPROVED: "success",
  REJECTED: "error",
};

export default function PayoutDetailPage() {
  return (
    <PrivateRoute>
      <AppShell>
        <PayoutDetailContent />
      </AppShell>
    </PrivateRoute>
  );
}

function PayoutDetailContent() {
  const { user, token } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [payout, setPayout] = useState<PayoutDetail | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Reject dialog
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const fetchPayout = useCallback(async () => {
    try {
      const [payoutRes, auditRes] = await Promise.all([
        fetch(`${API_URL}/api/payouts/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/payouts/${id}/audit`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (!payoutRes.ok) throw new Error("Failed to fetch payout");
      setPayout(await payoutRes.json());
      if (auditRes.ok) setAuditLogs(await auditRes.json());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load payout");
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    if (!token || !id) return;
    fetchPayout();
  }, [token, id, fetchPayout]);

  const handleAction = async (action: string, body?: object) => {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/payouts/${id}/${action}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || `Failed to ${action} payout`);
      }

      const actionLabels: Record<string, string> = { submit: "Payout submitted for approval", approve: "Payout approved", reject: "Payout rejected" };
      toast.success(actionLabels[action] || `Payout ${action} successful`);
      setRejectOpen(false);
      setRejectReason("");
      // Re-fetch both payout and audit logs
      setLoading(true);
      await fetchPayout();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Failed to ${action} payout`;
      setError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  if (!user) return null;

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={6}>
        <CircularProgress />
      </Box>
    );
  }

  if (!payout) {
    return <Alert severity="error">{error || "Payout not found"}</Alert>;
  }

  const canSubmit = user.role === "OPS" && payout.status === "Draft";
  const canApprove = user.role === "FINANCE" && payout.status === "Submitted";
  const canReject = user.role === "FINANCE" && payout.status === "Submitted";

  return (
    <>
      <Box display="flex" alignItems="center" gap={1} mb={2}>
        <Button
          variant="text"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={() => router.push("/payouts")}
        >
          Payouts
        </Button>
        <Typography variant="h5" fontWeight="bold">
          Payout Detail
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {/* Action buttons — prominent at top */}
      {(canSubmit || canApprove || canReject) && (
        <Paper sx={{ p: 2, mb: 3, display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center", bgcolor: canApprove || canReject ? "action.hover" : undefined }}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mr: 1 }}>
            {canSubmit && "This payout is in Draft. Submit it for approval."}
            {(canApprove || canReject) && "This payout is awaiting your review."}
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          {canSubmit && (
            <Button
              variant="contained"
              color="primary"
              startIcon={actionLoading ? <CircularProgress size={18} color="inherit" /> : <SendIcon />}
              disabled={actionLoading}
              onClick={() => handleAction("submit")}
            >
              Submit for Approval
            </Button>
          )}
          {canApprove && (
            <Button
              variant="contained"
              color="success"
              size="large"
              startIcon={actionLoading ? <CircularProgress size={18} color="inherit" /> : <CheckCircleIcon />}
              disabled={actionLoading}
              onClick={() => handleAction("approve")}
            >
              Approve
            </Button>
          )}
          {canReject && (
            <Button
              variant="contained"
              color="error"
              size="large"
              startIcon={<CancelIcon />}
              disabled={actionLoading}
              onClick={() => setRejectOpen(true)}
            >
              Reject
            </Button>
          )}
        </Paper>
      )}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">
            ₹{payout.amount.toLocaleString("en-IN")}
          </Typography>
          <Chip
            label={payout.status}
            color={STATUS_COLOR[payout.status] || "default"}
          />
        </Box>

        <Divider sx={{ mb: 2 }} />

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="caption" color="text.secondary">
              Vendor
            </Typography>
            <Typography>{payout.vendor_id?.name || "—"}</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="caption" color="text.secondary">
              Mode
            </Typography>
            <Typography>{payout.mode}</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="caption" color="text.secondary">
              Created By
            </Typography>
            <Typography>{payout.created_by?.email || "—"}</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="caption" color="text.secondary">
              Created At
            </Typography>
            <Typography>
              {new Date(payout.createdAt).toLocaleString("en-IN")}
            </Typography>
          </Grid>

          {payout.vendor_id?.upi_id && (
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" color="text.secondary">
                UPI ID
              </Typography>
              <Typography>{payout.vendor_id.upi_id}</Typography>
            </Grid>
          )}
          {payout.vendor_id?.bank_account && (
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" color="text.secondary">
                Bank Account
              </Typography>
              <Typography>{payout.vendor_id.bank_account}</Typography>
            </Grid>
          )}
          {payout.vendor_id?.ifsc && (
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" color="text.secondary">
                IFSC
              </Typography>
              <Typography>{payout.vendor_id.ifsc}</Typography>
            </Grid>
          )}

          {payout.note && (
            <Grid size={{ xs: 12 }}>
              <Typography variant="caption" color="text.secondary">
                Note
              </Typography>
              <Typography>{payout.note}</Typography>
            </Grid>
          )}

          {payout.decision_reason && (
            <Grid size={{ xs: 12 }}>
              <Typography variant="caption" color="text.secondary">
                Rejection Reason
              </Typography>
              <Alert severity="error" sx={{ mt: 0.5 }}>
                {payout.decision_reason}
              </Alert>
            </Grid>
          )}
        </Grid>
      </Paper>

      {/* Audit Trail */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Audit Trail
        </Typography>
        <Divider sx={{ mb: 2 }} />
        {auditLogs.length === 0 ? (
          <Typography color="text.secondary">No audit history available.</Typography>
        ) : (
          <Timeline
            sx={{
              [`& .${timelineItemClasses.root}:before`]: { flex: 0, padding: 0 },
              p: 0,
            }}
          >
            {auditLogs.map((log, idx) => (
              <TimelineItem key={log._id}>
                <TimelineSeparator>
                  <TimelineDot color={AUDIT_DOT_COLOR[log.action] || "grey"}>
                    {AUDIT_ICON[log.action]}
                  </TimelineDot>
                  {idx < auditLogs.length - 1 && <TimelineConnector />}
                </TimelineSeparator>
                <TimelineContent sx={{ pb: 3 }}>
                  <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                    <Chip
                      label={log.action}
                      size="small"
                      color={AUDIT_CHIP_COLOR[log.action] || "default"}
                      variant="outlined"
                    />
                    <Typography variant="body2">
                      by <strong>{log.performed_by?.email || "Unknown"}</strong>
                      {log.performed_by?.role && (
                        <Chip
                          label={log.performed_by.role}
                          size="small"
                          variant="outlined"
                          sx={{ ml: 0.5, height: 20, fontSize: "0.7rem" }}
                        />
                      )}
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(log.createdAt).toLocaleString("en-IN")}
                  </Typography>
                </TimelineContent>
              </TimelineItem>
            ))}
          </Timeline>
        )}
      </Paper>

      {/* Reject dialog */}
      <Dialog open={rejectOpen} onClose={() => setRejectOpen(false)} maxWidth="sm" fullWidth>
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
          <Button onClick={() => setRejectOpen(false)} disabled={actionLoading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={actionLoading || !rejectReason.trim()}
            onClick={() => handleAction("reject", { decision_reason: rejectReason })}
          >
            {actionLoading ? <CircularProgress size={20} color="inherit" /> : "Reject"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
