import React, { useEffect, useState } from "react";
import { MessageSquare, Star, User, Building2 } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import EmptyState from "../components/EmptyState";
import toast from "react-hot-toast";

const Feedback = () => {
  const { role } = useAuth();
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFeedback = async () => {
    try {
      setLoading(true);
      const res = await api.get("/visit-history");
      const rawVisits =
        res?.data?.data ??
        res?.data?.visits ??
        res?.data?.visitHistory ??
        (Array.isArray(res?.data) ? res.data : []);

      // Filter only visits where feedback has been given
      const withFeedback = rawVisits.filter((v) => v.feedbackGiven);
      setFeedbacks(withFeedback);
    } catch (err) {
      toast.error("Failed to load feedback");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  const renderStars = (rating) => {
    const r = rating || 5; // default to 5 if not set but marked as given
    return Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${i < r ? "text-yellow-400 fill-yellow-400" : "text-gray-300"}`}
      />
    ));
  };

  return (
    <section className="space-y-6 nm-fade-in">
      <div className="nm-card">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
            Customer Voice
          </p>
          <h1 className="text-[32px] font-medium leading-none text-[var(--nm-text)] flex items-center gap-3">
            <MessageSquare className="h-8 w-8 text-[var(--nm-accent)]" /> 
            {role === "admin" ? "All Feedback" : "My Feedback"}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
            {role === "admin"
              ? "Review feedback and ratings provided by customers for their visits."
              : "Review the feedback you have provided for past services."}
          </p>
        </div>
      </div>

      <div className="nm-card min-h-[400px]">
        {loading ? (
          <div className="flex justify-center py-12 text-[var(--nm-text-muted)]">
            Loading feedback...
          </div>
        ) : feedbacks.length === 0 ? (
          <EmptyState text="No feedback found." />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {feedbacks.map((f) => (
              <div key={f._id} className="nm-inset p-6 rounded-3xl space-y-4 flex flex-col h-full">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 nm-circle flex items-center justify-center text-[var(--nm-accent)]">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold text-[var(--nm-text)]">{f.user?.name || "Customer"}</p>
                      <p className="text-xs text-[var(--nm-text-muted)]">{new Date(f.arrivedAt || f.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex gap-0.5">
                    {renderStars(f.rating)}
                  </div>
                </div>
                
                <div className="flex-1 bg-[rgba(255,255,255,0.3)] p-4 rounded-2xl">
                  <p className="text-sm font-medium text-[var(--nm-text)] italic">
                    "{f.comment || "No comment provided. Service was rated successfully."}"
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-[var(--nm-text-muted)] pt-2 border-t border-[rgba(163,177,198,0.2)]">
                  <Building2 className="h-4 w-4" />
                  <span>{f.branch?.name || "Unknown Branch"} • {f.service?.name || "Service"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default Feedback;
