/** Fisher-Yates shuffle returning a new array. */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Build a predicate checking whether `g` is allowed to give to `r`. */
export function makeAllowed(forbidden: [string, string][]) {
  const blocked = new Set(forbidden.map(([g, r]) => `${g}\0${r}`));
  return (g: string, r: string) => g !== r && !blocked.has(`${g}\0${r}`);
}

/** Randomized augmenting-path search; tries free receivers first to minimize shifts. */
export function place(
  giver: string,
  members: string[],
  allowed: (g: string, r: string) => boolean,
  recvToGiver: Map<string, string>,
  seen = new Set<string>()
): boolean {
  const candidates = shuffle(members).filter(r => allowed(giver, r) && !seen.has(r));
  for (const r of candidates) {
    if (!recvToGiver.has(r)) {
      recvToGiver.set(r, giver);
      return true;
    }
  }
  for (const r of candidates) {
    seen.add(r);
    const prevGiver = recvToGiver.get(r)!;
    if (place(prevGiver, members, allowed, recvToGiver, seen)) {
      recvToGiver.set(r, giver);
      return true;
    }
  }
  return false;
}

/** Compute a valid Secret Santa matching (receiver -> giver), or null if impossible. */
export function draw(
  members: string[],
  forbidden: [string, string][]
): Map<string, string> | null {
  if (members.length < 2) return null;
  const allowed = makeAllowed(forbidden);
  const recvToGiver = new Map<string, string>();
  for (const giver of shuffle(members)) {
    if (!place(giver, members, allowed, recvToGiver)) return null;
  }
  return recvToGiver;
}

// current: giver -> receiver
export function repair(
  current: Map<string, string>,
  dropout: string,
  forbidden: [string, string][]
) {
  const members = [...current.keys()].filter(m => m !== dropout);
  const allowed = makeAllowed(forbidden);
  const recvToGiver = new Map<string, string>();
  let loose: string | undefined; // G: the one who was giving to the dropout

  for (const [g, r] of current) {
    if (g === dropout) continue;
    if (r === dropout) {
      loose = g;
      continue;
    }
    recvToGiver.set(r, g);
  }
  if (loose && !place(loose, members, allowed, recvToGiver)) return null;

  const next = new Map<string, string>();
  for (const [r, g] of recvToGiver) next.set(g, r);
  const changed = members.filter(g => current.get(g) !== next.get(g));
  return { assignments: next, changed }; // `changed` = the only people to notify
}
