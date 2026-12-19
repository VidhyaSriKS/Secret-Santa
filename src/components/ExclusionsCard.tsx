import { useState } from "react";
import { client, type MemberItem } from "../client";

interface ExclusionsCardProps {
  groupId: string;
  members: MemberItem[];
  initialForbidden: string[];
  onSaved: () => void;
}

export function ExclusionsCard({
  groupId,
  members,
  initialForbidden,
  onSaved,
}: ExclusionsCardProps) {
  const [forbidden, setForbidden] = useState<string[]>(initialForbidden);
  const [giverId, setGiverId] = useState(members[0]?.userId ?? "");
  const [receiverId, setReceiverId] = useState(members[1]?.userId ?? "");
  const [bothWays, setBothWays] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const nameOf = (id: string) =>
    members.find(m => m.userId === id)?.displayName ?? id;

  const effectiveGiver = members.some(m => m.userId === giverId)
    ? giverId
    : members[0]?.userId ?? "";
  const effectiveReceiver = members.some(m => m.userId === receiverId)
    ? receiverId
    : members[1]?.userId ?? "";

  function addExclusion() {
    setMessage(null);
    if (!effectiveGiver || !effectiveReceiver || effectiveGiver === effectiveReceiver) {
      setMessage("Pick two different members.");
      return;
    }
    const next = new Set(forbidden);
    next.add(`${effectiveGiver}>${effectiveReceiver}`);
    if (bothWays) next.add(`${effectiveReceiver}>${effectiveGiver}`);
    setForbidden([...next]);
  }

  function removePair(pairs: string[]) {
    setMessage(null);
    const toRemove = new Set(pairs);
    setForbidden(prev => prev.filter(p => !toRemove.has(p)));
  }

  // Collapse mutual pairs (A>B and B>A) into a single "A ↔ B" chip for readability
  const chips: { key: string; label: string; rawPairs: string[] }[] = [];
  const seen = new Set<string>();
  const forbiddenSet = new Set(forbidden);
  for (const pair of forbidden) {
    if (seen.has(pair)) continue;
    const [g, r] = pair.split(">");
    const reverse = `${r}>${g}`;
    if (forbiddenSet.has(reverse)) {
      seen.add(pair);
      seen.add(reverse);
      chips.push({
        key: `${pair}|${reverse}`,
        label: `${nameOf(g)} ↔ ${nameOf(r)}`,
        rawPairs: [pair, reverse],
      });
    } else {
      seen.add(pair);
      chips.push({
        key: pair,
        label: `${nameOf(g)} ↛ ${nameOf(r)}`,
        rawPairs: [pair],
      });
    }
  }

  async function saveExclusions() {
    setSaving(true);
    setMessage(null);
    try {
      const { errors } = await client.mutations.setExclusions({ groupId, forbidden });
      if (errors?.length) throw new Error(errors[0].message);
      setMessage("Exclusions saved.");
      onSaved();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to save exclusions");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2>Exclusions (Organizer)</h2>
      <p className="muted">Mark pairs who should not draw each other (e.g., couples).</p>

      {members.length < 2 ? (
        <p className="card-hint">
          Exclusions need at least 2 people in the group. Share your invite link to add friends.
        </p>
      ) : (
        <>
          <div className="exclusion-picker">
            <select value={effectiveGiver} onChange={e => setGiverId(e.target.value)}>
              {members.map(m => (
                <option key={m.userId} value={m.userId}>
                  {m.displayName}
                </option>
              ))}
            </select>
            <span>cannot draw</span>
            <select value={effectiveReceiver} onChange={e => setReceiverId(e.target.value)}>
              {members.map(m => (
                <option key={m.userId} value={m.userId}>
                  {m.displayName}
                </option>
              ))}
            </select>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={bothWays}
                onChange={e => setBothWays(e.target.checked)}
              />
              Couple (both ways)
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addExclusion}>
              Add Rule
            </button>
          </div>

          {chips.length === 0 ? (
            <p className="muted">No exclusions set yet.</p>
          ) : (
            <div className="chip-list">
              {chips.map(chip => (
                <span key={chip.key} className="chip">
                  {chip.label}
                  <button
                    type="button"
                    className="chip-remove"
                    aria-label={`Remove ${chip.label}`}
                    onClick={() => removePair(chip.rawPairs)}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="actions-row">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={saveExclusions}
            >
              {saving ? "Saving..." : "Save Exclusions"}
            </button>
            {message && <span className="muted">{message}</span>}
          </div>
        </>
      )}
    </section>
  );
}
