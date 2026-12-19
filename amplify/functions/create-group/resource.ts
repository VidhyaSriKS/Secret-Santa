import { defineFunction } from "@aws-amplify/backend";

export const createGroup = defineFunction({
  name: "create-group",
  entry: "./handler.ts",
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
