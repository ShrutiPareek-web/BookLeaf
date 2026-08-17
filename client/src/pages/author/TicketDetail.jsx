import { useEffect, useState, useRef } from "react";
import { useParams, useLocation } from "react-router-dom";
import api from "../../services/api";
import { getSocket } from "../../services/socket";
import StatusBadge from "../../components/StatusBadge";
import PriorityBadge from "../../components/PriorityBadge";
import { Spinner, ErrorBanner } from "../../components/Feedback";

export default function AuthorTicketDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  const load = () => {
    api
      .get(`/tickets/${id}`)
      .then((res) => {
        setTicket(res.data.data.ticket);
        setMessages(res.data.data.messages);
        setBook(res.data.data.book);
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load ticket."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Real-time: join this ticket's room, listen for updates, no manual refresh needed.
  useEffect(() => {
    const socket = getSocket();
    socket.emit("join-ticket", id);

    const handler = (payload) => {
      if (payload.newMessage) {
        setMessages((prev) => [...prev, payload.newMessage]);
      }
      if (payload.status) {
        setTicket((prev) => (prev ? { ...prev, status: payload.status } : prev));
      }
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

  if (loading) return <Spinner />;
  if (error) return <ErrorBanner message={error} />;
  if (!ticket) return null;

  return (
    <div className="max-w-3xl">
      {location.state?.justCreated && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3 mb-4">
          Your ticket was submitted successfully. Our team will get back to you shortly.
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm mb-4">
        <div className="flex items-start justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-semibold text-slate-800">{ticket.subject}</h2>
            <p className="text-xs text-slate-400 mt-1">
              {book ? book.title : "General / Account Level"} · Ticket #{ticket._id.slice(-6).toUpperCase()}
            </p>
          </div>
          <div className="flex gap-2">
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </div>
        </div>
        <p className="text-xs text-slate-400 mt-3">Category: {ticket.category}</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-600 mb-4">Conversation</h3>
        <div className="space-y-4 max-h-[28rem] overflow-y-auto pr-1">
          {messages.map((m) => (
            <div key={m._id} className={`flex ${m.senderRole === "AUTHOR" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-xl px-4 py-3 text-sm ${
                  m.senderRole === "AUTHOR" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-800"
                }`}
              >
                <p className="text-xs font-medium mb-1 opacity-70">
                  {m.senderRole === "AUTHOR" ? "My Query" : "BookLeaf Response"}
                </p>
                <p className="whitespace-pre-wrap">{m.message}</p>
                <p className="text-[10px] opacity-60 mt-1">{new Date(m.createdAt).toLocaleString("en-IN")}</p>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
}
