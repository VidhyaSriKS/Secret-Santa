import type { Schema } from "../../data/resource";
import { Amplify } from "aws-amplify";
import { generateClient } from "aws-amplify/data";
import { env } from "$amplify/env/join-group";
import { getAmplifyDataClientConfig } from "@aws-amplify/backend/function/runtime";

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);
const client = generateClient<Schema>();

export const handler: Schema["joinGroup"]["functionHandler"] = async (event) => {
  const caller = (event.identity as { sub: string }).sub;
  const inviteCode = event.arguments.inviteCode.trim().toUpperCase();
  const displayName = event.arguments.displayName.trim();

  if (!inviteCode || !displayName) throw new Error("Invite code and display name are required");

  const { data: matches } = await client.models.Group.listGroupByInviteCode({ inviteCode });
  const group = matches[0];
  if (!group) throw new Error("Invalid invite code");

  const { data: existing } = await client.models.Member.get({
    groupId: group.id,
    userId: caller,
  });

  if (existing) {
    if (existing.status === "dropped") throw new Error("You were removed from this group");
    return { groupId: group.id, inviteCode: group.inviteCode };
  }

  if (group.status !== "open") {
    throw new Error("Draw has already happened; joining is closed");
  }

  await client.models.Member.create({
    groupId: group.id,
    userId: caller,
    displayName,
    status: "active",
  });

  return { groupId: group.id, inviteCode: group.inviteCode };
};
