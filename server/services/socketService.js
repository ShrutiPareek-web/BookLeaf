const { Server } = require("socket.io");

let io = null;

/**
 * We keep this simple: every client, on connecting, joins a room named after
 * the ticket id(s) they care about via a "join-ticket" event. That way we can
 * emit an update just to people looking at that specific ticket, plus we also
 * broadcast a lighter "ticket-list-update" to everyone for list/queue screens.
 */
function initSocket(server, clientUrl) {
  io = new Server(server, {
    cors: { origin: clientUrl, credentials: true },
  });

  io.on("connection", (socket) => {
    socket.on("join-ticket", (ticketId) => {
      socket.join(`ticket:${ticketId}`);
    });

    socket.on("leave-ticket", (ticketId) => {
      socket.leave(`ticket:${ticketId}`);
    });

    // Admins join this room to get live updates on the ticket queue/dashboard
    socket.on("join-admin-room", () => {
      socket.join("admins");
    });
  });

  return io;
}

function emitTicketUpdate(ticketId, payload) {
  if (!io) return;
  io.to(`ticket:${ticketId}`).emit("ticket-updated", payload);
  io.to("admins").emit("ticket-list-updated", { ticketId, ...payload });
}

function emitNewTicket(payload) {
  if (!io) return;
  io.to("admins").emit("ticket-list-updated", payload);
}

module.exports = { initSocket, emitTicketUpdate, emitNewTicket };
