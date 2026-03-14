"use client";

import { useAuth } from "@/context/AuthContext";
import PrivateRoute from "@/components/PrivateRoute";
import AppShell from "@/components/AppShell";
import { useEffect, useState, useCallback, FormEvent } from "react";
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface Vendor {
  _id: string;
  name: string;
  upi_id: string;
  bank_account: string;
  ifsc: string;
  is_active: boolean;
  createdAt: string;
}

export default function VendorsPage() {
  return (
    <PrivateRoute>
      <AppShell>
        <VendorsContent />
      </AppShell>
    </PrivateRoute>
  );
}

function VendorsContent() {
  const { user, token } = useAuth();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add vendor dialog state
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", upi_id: "", bank_account: "", ifsc: "" });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchVendors = useCallback(async () => {
    if (user?.role !== "OPS" || !token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/vendors`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch vendors");
      setVendors(await res.json());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load vendors");
    } finally {
      setLoading(false);
    }
  }, [user, token]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  const handleOpen = () => {
    setForm({ name: "", upi_id: "", bank_account: "", ifsc: "" });
    setFormError("");
    setOpen(true);
  };

  const handleClose = () => {
    if (!submitting) setOpen(false);
  };

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/vendors`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to create vendor");
      }
      setOpen(false);
      toast.success("Vendor added successfully");
      await fetchVendors();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Failed to create vendor");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  if (user.role !== "OPS") {
    return <Alert severity="error">Access denied. Only OPS users can manage vendors.</Alert>;
  }

  return (
    <>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" fontWeight="bold">
          Vendors
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpen}>
          Add Vendor
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      ) : vendors.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography color="text.secondary">
            No vendors found. Add your first vendor to get started.
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Name</strong></TableCell>
                <TableCell><strong>UPI ID</strong></TableCell>
                <TableCell><strong>Bank Account</strong></TableCell>
                <TableCell><strong>IFSC</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {vendors.map((v) => (
                <TableRow key={v._id}>
                  <TableCell>{v.name}</TableCell>
                  <TableCell>{v.upi_id || "—"}</TableCell>
                  <TableCell>{v.bank_account || "—"}</TableCell>
                  <TableCell>{v.ifsc || "—"}</TableCell>
                  <TableCell>
                    <Chip
                      label={v.is_active ? "Active" : "Inactive"}
                      color={v.is_active ? "success" : "default"}
                      size="small"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Add Vendor Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>Add Vendor</DialogTitle>
          <DialogContent>
            {formError && (
              <Alert severity="error" sx={{ mb: 1 }}>
                {formError}
              </Alert>
            )}
            <TextField
              label="Vendor Name"
              required
              fullWidth
              margin="normal"
              value={form.name}
              onChange={handleChange("name")}
              autoFocus
            />
            <TextField
              label="UPI ID"
              fullWidth
              margin="normal"
              value={form.upi_id}
              onChange={handleChange("upi_id")}
              placeholder="vendor@upi"
            />
            <TextField
              label="Bank Account"
              fullWidth
              margin="normal"
              value={form.bank_account}
              onChange={handleChange("bank_account")}
            />
            <TextField
              label="IFSC Code"
              fullWidth
              margin="normal"
              value={form.ifsc}
              onChange={handleChange("ifsc")}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={submitting} sx={{ minWidth: 120 }}>
              {submitting ? <CircularProgress size={22} color="inherit" /> : "Save Vendor"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </>
  );
}
