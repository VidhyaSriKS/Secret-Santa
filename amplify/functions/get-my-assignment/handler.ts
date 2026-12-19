import type { Schema } from "../../data/resource";
import { Amplify } from "aws-amplify";
import { generateClient } from "aws-amplify/data";
import { env } from "$amplify/env/get-my-assignment";
import { getAmplifyDataClientConfig } from "@aws-amplify/backend/function/runtime";

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);
const client = generateClient<Schema>();

export const handler: Schema["getMyAssignment"]["functionHandler"] = async (event) => {
  const caller = (event.identity as { sub: string }).sub;
  const { groupId } = event.arguments;

  const { data: group } = await client.models.Group.get({ id: groupId });
  if (!group || group.status !== "drawn") {
    throw new Error("Draw has not happened yet");
  }

  const { data: assignment } = await client.models.Assignment.get({
    groupId,
    giverId: caller,
  });
  if (!assignment) {
    throw new Error("No assignment found for you in this group");
  }

  const [{ data: recipient }, { data: wishlist }] = await Promise.all([
    client.models.Member.get({ groupId, userId: assignment.receiverId }),
    client.models.Wishlist.get({ groupId, userId: assignment.receiverId }),
  ]);

  return {
    groupName: group.name,
    budget: group.budget,
    currency: group.currency ?? "INR",
    recipientName: recipient?.displayName ?? "Unknown",
    wishlistItems: wishlist?.items ?? [],
    notified: Boolean(assignment.notified),
  };
};
