import type { Schema } from "../../data/resource";
import { Amplify } from "aws-amplify";
import { generateClient } from "aws-amplify/data";
import { env } from "$amplify/env/create-group";
import { getAmplifyDataClientConfig } from "@aws-amplify/backend/function/runtime";
import { randomBytes } from "node:crypto";

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);
const client = generateClient<Schema>();

function makeInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  return Array.from(bytes, b => chars[b % chars.length]).join("");
}

export const handler: Schema["createSantaGroup"]["functionHandler"] = async (event) => {
  const caller = (event.identity as { sub: string }).sub;
  const name = event.arguments.name.trim();
  const displayName = event.arguments.displayName.trim();
  const budget = event.arguments.budget;
  const currency = (event.arguments.currency ?? "INR").trim() || "INR";

  if (!name || !displayName) throw new Error("Group name and display name are required");
  if (budget <= 0) throw new Error("Budget must be positive");

  const inviteCode = makeInviteCode();
  const { data: group, errors } = await client.models.Group.create({
    name,
    budget,
    currency,
    organizerId: caller,
    status: "open",
    inviteCode,
    forbidden: [],
  });
  if (errors?.length || !group) {
    throw new Error(errors?.[0]?.message ?? "Failed to create group");
  }

  await client.models.Member.create({
    groupId: group.id,
    userId: caller,
    displayName,
    status: "active",
  });

  return { groupId: group.id, inviteCode: group.inviteCode };
};
