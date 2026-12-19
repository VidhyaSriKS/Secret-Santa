import { defineFunction } from "@aws-amplify/backend";

export const handleDropout = defineFunction({
  name: "handle-dropout",
  entry: "./handler.ts",
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
