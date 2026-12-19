import type { Schema } from "../../data/resource";
import { Amplify } from "aws-amplify";
import { generateClient } from "aws-amplify/data";
import { env } from "$amplify/env/handle-dropout";
import { getAmplifyDataClientConfig } from "@aws-amplify/backend/function/runtime";
import { repair } from "../shared/matcher";

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);
const client = generateClient<Schema>();

export const handler: Schema["handleDropout"]["functionHandler"] = async (event) => {
  const caller = (event.identity as { sub: string }).sub;
  const { groupId, dropoutUserId } = event.arguments;

  const { data: group } = await client.models.Group.get({ id: groupId });
  if (!group || group.organizerId !== caller) throw new Error("Not allowed");
  if (group.status !== "drawn") throw new Error("Draw has not happened yet");

  const { data: member } = await client.models.Member.get({
    groupId,
    userId: dropoutUserId,
  });
  if (!member || member.status !== "active") {
    throw new Error("Member is not active");
  }

  const { data: allAssignments } = await client.models.Assignment.list({ groupId });
  const current = new Map<string, string>(
    allAssignments.map(a => [a.giverId, a.receiverId])
  );

  if (current.size - 1 < 3) {
    throw new Error("Need at least 3 members remaining; cannot repair");
  }

  const forbidden = (group.forbidden ?? [])
    .filter((s): s is string => !!s)
    .map(s => s.split(">") as [string, string]);

  const res = repair(current, dropoutUserId, forbidden);
  if (!res) {
    throw new Error("Cannot repair draw with remaining exclusions");
  }

  await client.models.Assignment.delete({ groupId, giverId: dropoutUserId });

  for (const giverId of res.changed) {
    const receiverId = res.assignments.get(giverId)!;
    await client.models.Assignment.update({
      groupId,
      giverId,
      receiverId,
      notified: true,
    });
  }

  await client.models.Member.update({
    groupId,
    userId: dropoutUserId,
    status: "dropped",
  });

  return `Dropout handled. ${res.changed.length} member(s) notified.`;
};
