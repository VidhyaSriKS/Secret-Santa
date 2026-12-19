import { generateClient } from "aws-amplify/data";
import type { Schema } from "../amplify/data/resource";

export const client = generateClient<Schema>();

if (import.meta.env.DEV) {
  (window as unknown as { client: typeof client }).client = client;
}

export type GroupItem = Schema["Group"]["type"];
export type MemberItem = Schema["Member"]["type"];
export type MyAssignment = Schema["MyAssignmentResult"]["type"];
