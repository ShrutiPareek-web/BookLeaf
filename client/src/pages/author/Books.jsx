import { useEffect, useState } from "react";
import api from "../../services/api";
import { Spinner, ErrorBanner, EmptyState } from "../../components/Feedback";

// Handles null/missing values gracefully instead of showing "null" or breaking.
function money(value) {
  if (value === null || value === undefined) return "Not available yet";
  return `₹${value.toLocaleString("en-IN")}`;
}

function dateStr(value) {
  if (!value) return "Not available yet";
  return new Date(value).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
}

export default function MyBooks() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/books")
      .then((res) => setBooks(res.data.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load books."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorBanner message={error} />;
  if (books.length === 0) return <EmptyState title="No books yet" subtitle="Your books will show up here once added." />;

  return (
    <div className="grid gap-4">
      {books.map((book) => {
        const inProduction = book.status !== "Published & Live";
        return (
          <div key={book.bookId} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-start justify-between flex-wrap gap-2">
              <div>
                <h3 className="font-semibold text-slate-800">{book.title}</h3>
                <p className="text-xs text-slate-400">{book.isbn || "ISBN not assigned yet"} · {book.genre}</p>
              </div>
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                  inProduction ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"
                }`}
              >
                {book.status}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 text-sm">
              <div>
                <p className="text-slate-400 text-xs">Publication Date</p>
                <p className="font-medium">{dateStr(book.publicationDate)}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">MRP</p>
                <p className="font-medium">{money(book.mrp)}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Copies Sold</p>
                <p className="font-medium">{book.totalCopiesSold ?? 0}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Print Partner</p>
                <p className="font-medium">{book.printPartner || "Not assigned yet"}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Total Royalty Earned</p>
                <p className="font-medium">{money(book.totalRoyaltyEarned)}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Royalty Paid</p>
                <p className="font-medium">{money(book.royaltyPaid)}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Royalty Pending</p>
                <p className="font-medium">{money(book.royaltyPending)}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Available On</p>
                <p className="font-medium">
                  {book.availableOn && book.availableOn.length > 0 ? book.availableOn.join(", ") : "Not listed yet"}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
