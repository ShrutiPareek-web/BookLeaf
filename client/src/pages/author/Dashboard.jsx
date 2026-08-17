import { useEffect, useState } from "react";
import api from "../../services/api";
import Card from "../../components/Card";
import { Spinner, ErrorBanner } from "../../components/Feedback";

export default function AuthorDashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/books/dashboard-summary")
      .then((res) => setSummary(res.data.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load dashboard."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorBanner message={error} />;
  if (!summary) return null;

  const rupee = (n) => `₹${n.toLocaleString("en-IN")}`;

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <Card title="Total Books" value={summary.totalBooks} />
        <Card title="Published Books" value={summary.publishedBooks} />
        <Card title="Total Copies Sold" value={summary.totalCopiesSold.toLocaleString("en-IN")} />
        <Card title="Total Royalty Earned" value={rupee(summary.totalRoyaltyEarned)} />
        <Card title="Royalty Paid" value={rupee(summary.royaltyPaid)} />
        <Card title="Royalty Pending" value={rupee(summary.royaltyPending)} />
        <Card title="Open Tickets" value={summary.openTickets} />
      </div>
    </div>
  );
}
