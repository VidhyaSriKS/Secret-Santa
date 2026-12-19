import { defineFunction } from "@aws-amplify/backend";

export const setExclusions = defineFunction({
  name: "set-exclusions",
  entry: "./handler.ts",
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
