import { describe, it, expect } from "vitest";
import { draw, repair, makeAllowed } from "./matcher";

const people = ["A", "B", "C", "D", "E", "F"];
const couples: [string, string][] = [["A", "B"], ["B", "A"], ["C", "D"], ["D", "C"]];

describe("draw", () => {
  it("never self-draws or breaks exclusions", () => {
    const ok = makeAllowed(couples);
    for (let i = 0; i < 300; i++) {
      const m = draw(people, couples)!; // receiver -> giver
      expect(m.size).toBe(people.length);
      for (const [r, g] of m) expect(ok(g, r)).toBe(true);
    }
  });
  it("returns null when impossible", () => {
    expect(draw(["A", "B", "C"], [["A", "B"], ["A", "C"]])).toBeNull();
  });
});

describe("repair", () => {
  it("changes few assignments and keeps rules", () => {
    const ok = makeAllowed(couples);
    const m = draw(people, couples)!;
    const current = new Map([...m].map(([r, g]) => [g, r])); // giver -> receiver
    const res = repair(current, "E", couples)!;
    expect(res.assignments.size).toBe(5);
    for (const [g, r] of res.assignments) expect(ok(g, r)).toBe(true);
    expect(res.changed.length).toBeLessThanOrEqual(5);
  });

  it("repairs when giver and dropout were drawing each other", () => {
    // A<->B swapped, C<->D swapped; B drops. A's recipient was B, B's was A.
    const current = new Map([["A", "B"], ["B", "A"], ["C", "D"], ["D", "C"]]);
    const res = repair(current, "B", [])!;
    expect(res).not.toBeNull();
    expect(res.assignments.get("A")).not.toBe("A"); // no self-draw after repair
    expect(res.assignments.size).toBe(3);
  });

  it("returns null when the repair is impossible", () => {
    const current = new Map([["A", "B"], ["B", "C"], ["C", "A"]]);
    // after B drops only A and C remain; forbid A>C so no valid pairing exists
    expect(repair(current, "B", [["A", "C"], ["C", "A"]])).toBeNull();
  });

  it("only flags the people whose recipient changed", () => {
    const m = draw(people, [])!;
    const current = new Map([...m].map(([r, g]) => [g, r]));
    const res = repair(current, "E", [])!;
    for (const g of res.changed) expect(res.assignments.get(g)).not.toBe(current.get(g));
    expect(res.changed.length).toBeLessThan(people.length - 1); // not a full redraw
  });
});
