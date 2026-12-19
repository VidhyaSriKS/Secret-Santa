import type { Schema } from "../../data/resource";
import { Amplify } from "aws-amplify";
import { generateClient } from "aws-amplify/data";
import { env } from "$amplify/env/set-exclusions";
import { getAmplifyDataClientConfig } from "@aws-amplify/backend/function/runtime";

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);
const client = generateClient<Schema>();

export const handler: Schema["setExclusions"]["functionHandler"] = async (event) => {
  const caller = (event.identity as { sub: string }).sub;
  const { groupId, forbidden } = event.arguments;

  const { data: group } = await client.models.Group.get({ id: groupId });
  if (!group || group.organizerId !== caller) throw new Error("Not allowed");
  if (group.status !== "open") throw new Error("Cannot edit exclusions after draw");

  const cleaned = forbidden.filter((s): s is string => typeof s === "string" && s.includes(">"));
  await client.models.Group.update({ id: groupId, forbidden: cleaned });

  return "Exclusions updated";
};
