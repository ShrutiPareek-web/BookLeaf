import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { ErrorBanner } from "../../components/Feedback";

export default function NewTicket() {
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [bookId, setBookId] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null); // UI only - see note below
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get("/books").then((res) => setBooks(res.data.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (subject.trim().length < 3) {
      setError("Subject is required.");
      return;
    }
    if (description.trim().length < 20) {
      setError("Description must be at least 20 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/tickets", {
        bookId: bookId || null,
        subject,
        description,
      });
      navigate(`/author/tickets/${res.data.data._id}`, { state: { justCreated: true } });
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
        <ErrorBanner message={error} />

        <div>
          <label className="text-sm font-medium text-slate-700">Which book is this about?</label>
          <select
            value={bookId}
            onChange={(e) => setBookId(e.target.value)}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">General / Account Level</option>
            {books.map((b) => (
              <option key={b.bookId} value={b.bookId}>
                {b.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Subject</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Short summary of your query"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Detailed Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={6}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Please describe your issue in detail (min. 20 characters)"
          />
          <p className="text-xs text-slate-400 mt-1">{description.trim().length}/20 characters minimum</p>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Attachment (optional)</label>
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-1 w-full text-sm"
          />
          <p className="text-xs text-amber-600 mt-1">
            Note: file upload UI only — actual file storage isn't wired up yet in this build (documented limitation).
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-brand-600 hover:bg-brand-700 text-white font-medium px-5 py-2 rounded-lg text-sm disabled:opacity-60"
        >
          {submitting ? "Submitting..." : "Submit Ticket"}
        </button>
      </form>
    </div>
  );
}
