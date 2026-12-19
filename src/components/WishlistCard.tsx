import { useEffect, useState, type FormEvent } from "react";
import { client } from "../client";

interface WishlistCardProps {
  groupId: string;
  userId: string;
}

export function WishlistCard({ groupId, userId }: WishlistCardProps) {
  const [items, setItems] = useState<string[]>([]);
  const [newItem, setNewItem] = useState("");
  const [exists, setExists] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data } = await client.models.Wishlist.get({ groupId, userId });
      if (!active) return;
      if (data) {
        setExists(true);
        setItems((data.items ?? []).filter((x): x is string => Boolean(x)));
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [groupId, userId]);

  function addItem(e: FormEvent) {
    e.preventDefault();
    const trimmed = newItem.trim();
    if (!trimmed) return;
    setItems(prev => [...prev, trimmed]);
    setNewItem("");
    setStatusMsg(null);
  }

  function removeItem(idx: number) {
    setItems(prev => prev.filter((_, i) => i !== idx));
    setStatusMsg(null);
  }

  async function saveWishlist() {
    setSaving(true);
    setStatusMsg(null);
    try {
      if (exists) {
        // Cast avoids Amplify Gen 2 TS inference quirk on composite key + array field
        const { errors } = await client.models.Wishlist.update({ groupId, userId, items } as never);
        if (errors?.length) throw new Error(errors[0].message);
      } else {
        const { errors } = await client.models.Wishlist.create({ groupId, userId, items } as never);
        if (errors?.length) throw new Error(errors[0].message);
        setExists(true);
      }
      setStatusMsg("Wishlist saved!");
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to save wishlist");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2>My Wishlist</h2>
      <p className="muted">Only you and your Secret Santa can see these items.</p>

      <form onSubmit={addItem} className="inline-form">
        <input
          placeholder="Add a gift idea or link..."
          value={newItem}
          onChange={e => setNewItem(e.target.value)}
        />
        <button className="btn btn-secondary" type="submit">
          Add
        </button>
      </form>

      {items.length === 0 ? (
        <p className="muted">No items yet.</p>
      ) : (
        <ul className="item-list">
          {items.map((item, idx) => (
            <li key={`${item}-${idx}`} className="item-row">
              <span>{item}</span>
              <button
                type="button"
                className="btn-link"
                onClick={() => removeItem(idx)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="actions-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={saving}
          onClick={saveWishlist}
        >
          {saving ? "Saving..." : "Save Wishlist"}
        </button>
        {statusMsg && <span className="muted">{statusMsg}</span>}
      </div>
    </section>
  );
}
