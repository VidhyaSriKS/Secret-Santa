import { defineFunction } from "@aws-amplify/backend";

export const runDraw = defineFunction({
  name: "run-draw",
  entry: "./handler.ts",
  timeoutSeconds: 15,
  resourceGroupName: "data", // avoids a circular-dependency error with the data stack
});
