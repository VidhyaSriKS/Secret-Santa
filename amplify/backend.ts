import { defineBackend } from "@aws-amplify/backend";
import { auth } from "./auth/resource";
import { data } from "./data/resource";
import { runDraw } from "./functions/run-draw/resource";
import { createGroup } from "./functions/create-group/resource";
import { joinGroup } from "./functions/join-group/resource";
import { setExclusions } from "./functions/set-exclusions/resource";
import { getMyAssignment } from "./functions/get-my-assignment/resource";
import { handleDropout } from "./functions/handle-dropout/resource";

defineBackend({
  auth,
  data,
  runDraw,
  createGroup,
  joinGroup,
  setExclusions,
  getMyAssignment,
  handleDropout,
});
