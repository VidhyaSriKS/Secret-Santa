import type { Schema } from "../../data/resource";
import { Amplify } from "aws-amplify";
import { generateClient } from "aws-amplify/data";
import { env } from "$amplify/env/run-draw";
import { getAmplifyDataClientConfig } from "@aws-amplify/backend/function/runtime";
import { draw } from "../shared/matcher";

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);
const client = generateClient<Schema>();

export const handler: Schema["runDraw"]["functionHandler"] = async (event) => {
  const caller = (event.identity as { sub: string }).sub;
  const { groupId } = event.arguments;

  const { data: group } = await client.models.Group.get({ id: groupId });
  if (!group || group.organizerId !== caller) throw new Error("Not allowed");
  if (group.status !== "open") throw new Error("Draw already done");

  const { data: all } = await client.models.Member.list({ groupId });
  const ids = all.filter(m => m.status === "active").map(m => m.userId);
  if (ids.length < 3) throw new Error("Need at least 3 members");

  const forbidden = (group.forbidden ?? [])
    .filter((s): s is string => !!s)
    .map(s => s.split(">") as [string, string]);

  const result = draw(ids, forbidden); // receiver -> giver
  if (!result) throw new Error("These exclusions make a valid draw impossible");

  for (const [receiverId, giverId] of result) {
    await client.models.Assignment.create({ groupId, giverId, receiverId });
  }
  await client.models.Group.update({ id: groupId, status: "drawn" });
  return `Draw complete for ${ids.length} members`; // never return pairs
};
