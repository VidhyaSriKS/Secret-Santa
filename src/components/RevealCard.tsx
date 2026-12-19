import { useState } from "react";
import { client, type MyAssignment } from "../client";

interface RevealCardProps {
  groupId: string;
}

export function RevealCard({ groupId }: RevealCardProps) {
  const [assignment, setAssignment] = useState<MyAssignment | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadAndReveal() {
    setLoading(true);
    setError(null);
    try {
      const { data, errors } = await client.queries.getMyAssignment({ groupId });
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? "Could not load your assignment");
      }
      setAssignment(data);
      setRevealed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your assignment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card card-highlight">
      <h2>Your Secret Santa Assignment</h2>

      {error && <div className="banner banner-error">{error}</div>}

      {!assignment || !revealed ? (
        <div className="reveal-box">
          <p className="card-hint">
            The draw is complete! Only you can see who you drew.
          </p>
          <button
            className="btn btn-primary"
            disabled={loading}
            onClick={assignment ? () => setRevealed(true) : loadAndReveal}
          >
            {loading ? "Unwrapping..." : "Tap to reveal"}
          </button>
        </div>
      ) : (
        <div className="stack">
          {assignment.notified && (
            <div className="banner banner-notice">
              Heads up! A member dropped out and your recipient was updated.
            </div>
          )}

          <div className="reveal-result">
            <span className="muted">You are Secret Santa for</span>
            <h3 className="recipient-name">{assignment.recipientName}</h3>
            <p className="muted">
              Suggested budget: <strong>{assignment.currency} {assignment.budget}</strong>
            </p>
          </div>

          <div>
            <h4>{assignment.recipientName}'s Wishlist</h4>
            {!assignment.wishlistItems?.length ? (
              <p className="muted">They haven't added any wishlist items yet.</p>
            ) : (
              <ul className="item-list">
                {assignment.wishlistItems.map((item, idx) => (
                  <li key={`${item}-${idx}`} className="item-row">
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="actions-row">
            <button className="btn btn-secondary" disabled={loading} onClick={loadAndReveal}>
              {loading ? "Refreshing..." : "Refresh Recipient / Wishlist"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRevealed(false)}
            >
              Hide Name
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
