import { defineFunction } from "@aws-amplify/backend";

export const getMyAssignment = defineFunction({
  name: "get-my-assignment",
  entry: "./handler.ts",
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
