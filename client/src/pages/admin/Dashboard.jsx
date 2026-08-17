import { useEffect, useState } from "react";
import api from "../../services/api";
import Card from "../../components/Card";
import { Spinner, ErrorBanner } from "../../components/Feedback";

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/tickets/admin/dashboard-summary")
      .then((res) => setSummary(res.data.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load dashboard."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorBanner message={error} />;
  if (!summary) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      <Card title="Total Tickets" value={summary.totalTickets} />
      <Card title="Open Tickets" value={summary.openTickets} />
      <Card title="In Progress" value={summary.inProgressTickets} />
      <Card title="Critical Tickets" value={summary.criticalTickets} />
      <Card title="High Priority Tickets" value={summary.highPriorityTickets} />
      <Card title="Resolved Tickets" value={summary.resolvedTickets} />
    </div>
  );
}
