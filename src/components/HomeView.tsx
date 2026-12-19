import { useEffect, useState, type FormEvent } from "react";
import { client, type GroupItem } from "../client";

interface HomeViewProps {
  userId: string;
  initialInviteCode: string;
  onSelectGroup: (groupId: string) => void;
}

export function HomeView({ userId, initialInviteCode, onSelectGroup }: HomeViewProps) {
  const [myGroups, setMyGroups] = useState<GroupItem[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  // Create form
  const [groupName, setGroupName] = useState("");
  const [budget, setBudget] = useState("500");
  const [currency, setCurrency] = useState("INR");
  const [createDisplayName, setCreateDisplayName] = useState("");
  const [creating, setCreating] = useState(false);

  // Join form
  const [inviteCode, setInviteCode] = useState(initialInviteCode);
  const [joinDisplayName, setJoinDisplayName] = useState("");
  const [joining, setJoining] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [{ data: memberships }, { data: groups }] = await Promise.all([
          client.models.Member.list(),
          client.models.Group.list(),
        ]);
        if (!active) return;
        const myGroupIds = new Set(
          memberships.filter(m => m.userId === userId).map(m => m.groupId)
        );
        setMyGroups(groups.filter(g => myGroupIds.has(g.id)));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load groups");
      } finally {
        if (active) setLoadingGroups(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [userId]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const { data, errors } = await client.mutations.createSantaGroup({
        name: groupName.trim(),
        budget: Number(budget),
        currency,
        displayName: createDisplayName.trim(),
      });
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? "Failed to create group");
      }
      onSelectGroup(data.groupId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create group");
    } finally {
      setCreating(false);
    }
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setJoining(true);
    try {
      const { data, errors } = await client.mutations.joinGroup({
        inviteCode: inviteCode.trim().toUpperCase(),
        displayName: joinDisplayName.trim(),
      });
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? "Failed to join group");
      }
      onSelectGroup(data.groupId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join group");
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="stack">
      {error && <div className="banner banner-error">{error}</div>}

      <section className="card">
        <h2>My Groups</h2>
        {loadingGroups ? (
          <p className="muted">Loading your groups...</p>
        ) : myGroups.length === 0 ? (
          <p className="muted">You haven't joined any Secret Santa groups yet.</p>
        ) : (
          <ul className="group-list">
            {myGroups.map(g => (
              <li key={g.id} className="group-row">
                <div>
                  <strong>{g.name}</strong>
                  <span className="muted">
                    {" "}
                    · {g.currency ?? "INR"} {g.budget}
                  </span>
                  <span className={`badge badge-${g.status ?? "open"}`}>
                    {g.status ?? "open"}
                  </span>
                </div>
                <button className="btn btn-secondary" onClick={() => onSelectGroup(g.id)}>
                  Open
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Create a Group</h2>
          <form onSubmit={handleCreate} className="form">
            <label>
              Group Name
              <input
                required
                placeholder="Office Secret Santa"
                value={groupName}
                onChange={e => setGroupName(e.target.value)}
              />
            </label>
            <div className="row-2">
              <label>
                Budget
                <input
                  required
                  type="number"
                  min={1}
                  value={budget}
                  onChange={e => setBudget(e.target.value)}
                />
              </label>
              <label>
                Currency
                <select value={currency} onChange={e => setCurrency(e.target.value)}>
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </label>
            </div>
            <label>
              Your Display Name
              <input
                required
                placeholder="Asha"
                value={createDisplayName}
                onChange={e => setCreateDisplayName(e.target.value)}
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create Group"}
            </button>
          </form>
        </section>

        <section className="card">
          <h2>Join with Invite Code</h2>
          <form onSubmit={handleJoin} className="form">
            <label>
              Invite Code
              <input
                required
                placeholder="ABC123"
                value={inviteCode}
                onChange={e => setInviteCode(e.target.value.toUpperCase())}
              />
            </label>
            <label>
              Your Display Name
              <input
                required
                placeholder="Ravi"
                value={joinDisplayName}
                onChange={e => setJoinDisplayName(e.target.value)}
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={joining}>
              {joining ? "Joining..." : "Join Group"}
            </button>
            <p className="hint-below">Your organizer can't see who you draw.</p>
          </form>
        </section>
      </div>
    </div>
  );
}
