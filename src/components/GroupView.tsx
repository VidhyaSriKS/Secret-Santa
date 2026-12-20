import { useCallback, useEffect, useState } from "react";
import { client, type GroupItem, type MemberItem } from "../client";
import { ExclusionsCard } from "./ExclusionsCard";
import { RevealCard } from "./RevealCard";
import { WishlistCard } from "./WishlistCard";

interface GroupViewProps {
  groupId: string;
  userId: string;
  onBack: () => void;
}

export function GroupView({ groupId, userId, onBack }: GroupViewProps) {
  const [group, setGroup] = useState<GroupItem | null>(null);
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const loadGroup = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: g }, { data: m }] = await Promise.all([
        client.models.Group.get({ id: groupId }),
        client.models.Member.list({ filter: { groupId: { eq: groupId } } }),
      ]);
      setGroup(g ?? null);
      setMembers(m);
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to load group",
      });
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  if (loading && !group) {
    return <p className="muted">Loading group...</p>;
  }

  if (!group) {
    return (
      <div className="card">
        <p>Group not found.</p>
        <button className="btn btn-secondary" onClick={onBack}>
          Back
        </button>
      </div>
    );
  }

  const isOrganizer = group.organizerId === userId;
  const activeMembers = members.filter(m => m.status === "active");
  const myMember = members.find(m => m.userId === userId);
  const isDrawn = group.status === "drawn";
  const hasExclusions = (group.forbidden ?? []).some(Boolean);
  const inviteLink = `${window.location.origin}?invite=${group.inviteCode}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Join our Secret Santa group "${group.name}"! ${inviteLink}`
  )}`;

  const currentStep = isDrawn
    ? 5
    : activeMembers.length < 3
    ? 1
    : hasExclusions
    ? 4
    : 2;

  const steps = [
    { num: 1, label: "Invite" },
    { num: 2, label: "Wishlists" },
    { num: 3, label: "Exclusions" },
    { num: 4, label: "Draw" },
    { num: 5, label: "Reveal" },
  ];

  async function copyInviteLink() {
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function triggerDraw() {
    setBusy(true);
    setBanner(null);
    try {
      const { data, errors } = await client.mutations.runDraw({ groupId });
      if (errors?.length) throw new Error(errors[0].message);
      setBanner({ kind: "info", text: data ?? "Draw complete!" });
      await loadGroup();
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Draw failed",
      });
    } finally {
      setBusy(false);
    }
  }

  async function removeDropout(member: MemberItem) {
    if (
      !window.confirm(
        `Remove ${member.displayName}? This repairs the draw. Only affected people are notified.`
      )
    ) {
      return;
    }
    setBusy(true);
    setBanner(null);
    try {
      const { data, errors } = await client.mutations.handleDropout({
        groupId,
        dropoutUserId: member.userId,
      });
      if (errors?.length) throw new Error(errors[0].message);
      setBanner({ kind: "info", text: data ?? "Dropout handled." });
      await loadGroup();
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not handle dropout",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <button className="btn btn-secondary" onClick={onBack}>
          ← All Groups
        </button>
        <button className="btn btn-secondary" onClick={loadGroup} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="progress-strip" aria-label="Group progress">
        {steps.map(s => (
          <span
            key={s.num}
            className={`step-pill ${
              s.num < currentStep ? "done" : s.num === currentStep ? "active" : ""
            }`}
          >
            {s.num < currentStep ? `✓ ${s.label}` : s.label}
          </span>
        ))}
      </div>

      {banner && (
        <div className={`banner ${banner.kind === "error" ? "banner-error" : "banner-notice"}`}>
          {banner.text}
        </div>
      )}

      <section className="card">
        <div className="group-header">
          <div>
            <h2>{group.name}</h2>
            <p className="muted">
              Budget: <strong>{group.currency ?? "INR"} {group.budget}</strong> · Status:{" "}
              <span className={`badge badge-${group.status ?? "open"}`}>
                {group.status ?? "open"}
              </span>
            </p>
          </div>
          <div className="invite-box">
            <span className="muted">Invite code:</span>
            <code className="invite-code">{group.inviteCode}</code>
            <button className="btn btn-secondary btn-sm" onClick={copyInviteLink}>
              {copied ? "Copied!" : "Copy Link"}
            </button>
            <a
              className="btn btn-whatsapp btn-sm"
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
          </div>
        </div>

        <h3>Members ({activeMembers.length} active)</h3>
        <ul className="item-list">
          {members.map(m => (
            <li key={m.userId} className="item-row">
              <span>
                <strong>{m.displayName}</strong>
                {m.userId === userId && <span className="tag">You</span>}
                {m.userId === group.organizerId && <span className="tag">Organizer</span>}
                {m.status === "dropped" && <span className="badge badge-dropped">dropped</span>}
              </span>
              {isOrganizer && isDrawn && m.status === "active" && m.userId !== userId && (
                <button
                  className="btn-link danger"
                  disabled={busy}
                  onClick={() => removeDropout(m)}
                >
                  Remove Dropout
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {isDrawn && myMember?.status === "active" && <RevealCard groupId={groupId} />}

      {myMember?.status === "active" && <WishlistCard groupId={groupId} userId={userId} />}

      {!isOrganizer && !isDrawn && myMember?.status === "active" && (
        <section className="card">
          <h2>Waiting for Organizer</h2>
          <p className="card-hint">
            Only{" "}
            <strong>
              {members.find(m => m.userId === group.organizerId)?.displayName ?? "the organizer"}
            </strong>{" "}
            can set exclusions and run the draw. Once they run it, click <strong>Refresh</strong>{" "}
            above to reveal your recipient.
          </p>
        </section>
      )}

      {isOrganizer && !isDrawn && (
        <>
          <ExclusionsCard
            groupId={groupId}
            members={activeMembers}
            initialForbidden={(group.forbidden ?? []).filter((x): x is string => Boolean(x))}
            onSaved={loadGroup}
          />

          <section className="card">
            <h2>Run the Draw</h2>
            <p className="card-hint">
              Once everyone has joined and exclusions are saved, start the Secret Santa draw.
            </p>
            <button
              className="btn btn-primary"
              disabled={busy || activeMembers.length < 3}
              onClick={triggerDraw}
            >
              {busy
                ? "Running Draw..."
                : activeMembers.length < 3
                ? `Need at least 3 members (${activeMembers.length}/3)`
                : `Run Draw for ${activeMembers.length} Members`}
            </button>
            <p className="hint-below">
              The organizer can't see who drew whom. The app never shows assignments to anyone
              but the giver.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
