import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import api from "../../services/api";
import { getSocket } from "../../services/socket";
import StatusBadge from "../../components/StatusBadge";
import PriorityBadge from "../../components/PriorityBadge";
import { Spinner, ErrorBanner, Toast } from "../../components/Feedback";

const CATEGORIES = [
  "Royalty & Payments",
  "ISBN & Metadata Issues",
  "Printing & Quality",
  "Distribution & Availability",
  "Book Status & Production Updates",
  "General Inquiry",
];
const PRIORITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
const STATUSES = ["OPEN", "IN PROGRESS", "RESOLVED", "CLOSED"];

export default function AdminTicketDetail() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [notes, setNotes] = useState([]);
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [draft, setDraft] = useState("");
  const [wasAiDrafted, setWasAiDrafted] = useState(false);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [noteText, setNoteText] = useState("");

  const bottomRef = useRef(null);

  const load = () => {
    api
      .get(`/tickets/${id}`)
      .then((res) => {
        setTicket(res.data.data.ticket);
        setMessages(res.data.data.messages);
        setNotes(res.data.data.internalNotes);
        setBook(res.data.data.book);
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load ticket."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    const socket = getSocket();
    socket.emit("join-ticket", id);
    const handler = (payload) => {
      if (payload.newMessage) setMessages((prev) => [...prev, payload.newMessage]);
      if (payload.status) setTicket((prev) => (prev ? { ...prev, status: payload.status } : prev));
    };
    socket.on("ticket-updated", handler);
    return () => {
      socket.emit("leave-ticket", id);
      socket.off("ticket-updated", handler);
    };
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const updateField = async (field, value) => {
    try {
      const res = await api.patch(`/tickets/${id}/${field}`, { [field]: value });
      setTicket(res.data.data);
      showToast(`${field[0].toUpperCase() + field.slice(1)} updated.`);
    } catch (err) {
      showToast(err.response?.data?.message || "Update failed.");
    }
  };

  const assignToMe = async () => {
    try {
      const res = await api.patch(`/tickets/${id}/assign`);
      setTicket(res.data.data);
      showToast("Assigned to you.");
    } catch (err) {
      showToast(err.response?.data?.message || "Could not assign.");
    }
  };

  const generateDraft = async () => {
    setGenerating(true);
    setAiUnavailable(false);
    try {
      const res = await api.post(`/tickets/${id}/ai-response`);
      if (res.data.data.aiAvailable) {
        setDraft(res.data.data.draft);
        setWasAiDrafted(true);
      } else {
        setAiUnavailable(true);
        showToast("AI classification unavailable. Please review manually.");
      }
    } catch (err) {
      setAiUnavailable(true);
      showToast(err.response?.data?.message || "AI response generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const sendResponse = async () => {
    if (!draft.trim()) return;
    setSending(true);
    try {
      await api.post(`/tickets/${id}/messages`, { message: draft, wasAiDrafted });
      setDraft("");
      setWasAiDrafted(false);
      showToast("Response sent to author.");
    } catch (err) {
      showToast(err.response?.data?.message || "Could not send response.");
    } finally {
      setSending(false);
    }
  };

  const addNote = async () => {
    if (!noteText.trim()) return;
    try {
      const res = await api.post(`/tickets/${id}/internal-notes`, { note: noteText });
      setNotes((prev) => [res.data.data, ...prev]);
      setNoteText("");
    } catch (err) {
      showToast(err.response?.data?.message || "Could not add note.");
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBanner message={error} />;
  if (!ticket) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr_1fr] gap-4">
      {/* LEFT: Ticket info */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm h-fit">
        <h3 className="text-sm font-semibold text-slate-600 mb-3">Ticket Information</h3>
        <p className="font-medium text-slate-800">{ticket.subject}</p>
        <p className="text-xs text-slate-400 mt-1">Ticket #{ticket._id.slice(-6).toUpperCase()}</p>

        <div className="mt-4 space-y-2 text-sm">
          <p><span className="text-slate-400">Author:</span> {ticket.authorId}</p>
          <p><span className="text-slate-400">Book:</span> {book ? book.title : "General / Account Level"}</p>
          <p><span className="text-slate-400">Created:</span> {new Date(ticket.createdAt).toLocaleString("en-IN")}</p>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-400 mb-1">Original Query</p>
          <p className="text-sm text-slate-700 whitespace-pre-wrap">{ticket.description}</p>
        </div>

        {book && (
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm space-y-1">
            <p className="text-xs text-slate-400 mb-1">Book Snapshot</p>
            <p>Status: {book.status}</p>
            <p>MRP: {book.mrp !== null ? `₹${book.mrp}` : "Not available yet"}</p>
            <p>Royalty Pending: ₹{book.royaltyPending}</p>
          </div>
        )}
      </div>

      {/* CENTER: Conversation */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col">
        <h3 className="text-sm font-semibold text-slate-600 mb-3">Conversation</h3>
        <div className="space-y-4 max-h-[24rem] overflow-y-auto pr-1 flex-1">
          {messages.map((m) => (
            <div key={m._id} className={`flex ${m.senderRole === "ADMIN" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${m.senderRole === "ADMIN" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-800"}`}>
                <p className="text-xs font-medium mb-1 opacity-70">{m.senderRole === "ADMIN" ? "BookLeaf Response" : "Author Query"}</p>
                <p className="whitespace-pre-wrap">{m.message}</p>
                <p className="text-[10px] opacity-60 mt-1">{new Date(m.createdAt).toLocaleString("en-IN")}</p>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-slate-500">Response Editor</p>
            <button
              onClick={generateDraft}
              disabled={generating}
              className="text-xs px-3 py-1.5 rounded-lg border border-brand-200 text-brand-700 hover:bg-brand-50 disabled:opacity-60"
            >
              {generating ? "Generating..." : "✨ Generate AI Response"}
            </button>
          </div>
          {aiUnavailable && (
            <p className="text-xs text-amber-600 mb-2">AI response unavailable right now. Please write manually below.</p>
          )}
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={5}
            placeholder="Write or generate a response for the author..."
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <button
            onClick={sendResponse}
            disabled={sending || !draft.trim()}
            className="mt-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-60"
          >
            {sending ? "Sending..." : "Send Response"}
          </button>
        </div>
      </div>

      {/* RIGHT: Controls + Internal Notes */}
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-semibold text-slate-600">Ticket Controls</h3>

          <div>
            <p className="text-xs text-slate-400 mb-1">Category</p>
            <select
              value={ticket.category}
              onChange={(e) => updateField("category", e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs text-slate-400 mb-1">Priority</p>
            <select
              value={ticket.priority}
              onChange={(e) => updateField("priority", e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs text-slate-400 mb-1">Status</p>
            <select
              value={ticket.status}
              onChange={(e) => updateField("status", e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex gap-2"><PriorityBadge priority={ticket.priority} /><StatusBadge status={ticket.status} /></div>
            <button onClick={assignToMe} className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50">
              Assign to Me
            </button>
          </div>

          {ticket.aiClassificationStatus === "FAILED" && (
            <p className="text-xs text-amber-600 pt-1">AI classification unavailable. Please review manually.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-600 mb-3">Internal Notes (admin-only)</h3>
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            rows={3}
            placeholder="Add a note visible only to the ops team..."
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <button onClick={addNote} className="mt-2 text-sm px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50">
            Add Note
          </button>

          <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
            {notes.map((n) => (
              <div key={n._id} className="bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 text-xs">
                <p className="text-slate-700">{n.note}</p>
                <p className="text-slate-400 mt-1">{n.adminId?.name} · {new Date(n.createdAt).toLocaleString("en-IN")}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}
