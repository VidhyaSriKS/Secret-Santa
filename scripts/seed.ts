// Usage: npx tsx scripts/seed.ts <INVITE_CODE>
import { readFileSync } from "node:fs";
import { Amplify } from "aws-amplify";
import { fetchAuthSession, signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "../amplify/data/resource";

const inviteCode = process.argv[2]?.trim().toUpperCase();
if (!inviteCode) {
  console.error("Usage: npx tsx scripts/seed.ts <INVITE_CODE>");
  process.exit(1);
}

Amplify.configure(JSON.parse(readFileSync("./amplify_outputs.json", "utf8")));
const client = generateClient<Schema>({ authMode: "userPool" });

const users = [
  { name: "Ravi", email: "ravi@test.com", items: ["French press", "Filter coffee beans"] },
  { name: "Meera", email: "meera@test.com", items: ["Scented candle", "Paperback mystery"] },
  { name: "Kiran", email: "kiran@test.com", items: ["Desk mat", "USB-C cable"] },
  { name: "Divya", email: "divya@test.com", items: ["Matcha tin", "Ceramic mug"] },
  { name: "Arjun", email: "arjun@test.com", items: ["Running socks", "Water bottle"] },
];

for (const u of users) {
  await signOut().catch(() => {});
  await signIn({ username: u.email, password: "Santa#2026x" });
  const session = await fetchAuthSession();
  const userId = session.userSub!;

  const { data, errors } = await client.mutations.joinGroup({
    inviteCode,
    displayName: u.name,
  });
  if (errors?.length || !data) {
    console.error(`Failed for ${u.name}:`, errors);
    continue;
  }

  await client.models.Wishlist.create({
    groupId: data.groupId,
    userId,
    items: u.items,
  } as never);

  console.log(`Joined & added wishlist: ${u.name}`);
  await signOut();
}
