import { a, defineData, type ClientSchema } from "@aws-amplify/backend";
import { runDraw } from "../functions/run-draw/resource";
import { createGroup } from "../functions/create-group/resource";
import { joinGroup } from "../functions/join-group/resource";
import { setExclusions } from "../functions/set-exclusions/resource";
import { getMyAssignment } from "../functions/get-my-assignment/resource";
import { handleDropout } from "../functions/handle-dropout/resource";

const schema = a.schema({
  Group: a.model({
    name: a.string().required(),
    budget: a.integer().required(),
    currency: a.string().default("INR"),
    organizerId: a.string().required(),
    status: a.string().default("open"), // open | drawn
    inviteCode: a.string().required(),
    forbidden: a.string().array(), // "A>B" strings
  })
    .secondaryIndexes(index => [index("inviteCode")])
    .authorization(allow => [allow.authenticated().to(["read"])]),

  Member: a.model({
    groupId: a.string().required(),
    userId: a.string().required(),
    displayName: a.string().required(),
    status: a.string().default("active"), // active | dropped
  })
    .identifier(["groupId", "userId"])
    .authorization(allow => [allow.authenticated().to(["read"])]),

  Wishlist: a.model({
    groupId: a.string().required(),
    userId: a.string().required(),
    items: a.string().array(),
  })
    .identifier(["groupId", "userId"])
    .authorization(allow => [allow.owner()]), // only the author; Santa reads via Lambda

  // No user is ever placed in "internal-only", so clients cannot access Assignment;
  // Lambdas access it via IAM through schema-level allow.resource(...)
  Assignment: a.model({
    groupId: a.string().required(),
    giverId: a.string().required(),
    receiverId: a.string().required(),
    notified: a.boolean().default(false),
  })
    .identifier(["groupId", "giverId"])
    .authorization(allow => [allow.group("internal-only")]),

  GroupJoinResult: a.customType({
    groupId: a.string().required(),
    inviteCode: a.string().required(),
  }),

  MyAssignmentResult: a.customType({
    groupName: a.string().required(),
    budget: a.integer().required(),
    currency: a.string().required(),
    recipientName: a.string().required(),
    wishlistItems: a.string().array(),
    notified: a.boolean().required(),
  }),

  createSantaGroup: a
    .mutation()
    .arguments({
      name: a.string().required(),
      budget: a.integer().required(),
      currency: a.string(),
      displayName: a.string().required(),
    })
    .returns(a.ref("GroupJoinResult"))
    .authorization(allow => [allow.authenticated()])
    .handler(a.handler.function(createGroup)),

  joinGroup: a
    .mutation()
    .arguments({
      inviteCode: a.string().required(),
      displayName: a.string().required(),
    })
    .returns(a.ref("GroupJoinResult"))
    .authorization(allow => [allow.authenticated()])
    .handler(a.handler.function(joinGroup)),

  setExclusions: a
    .mutation()
    .arguments({
      groupId: a.string().required(),
      forbidden: a.string().array().required(),
    })
    .returns(a.string())
    .authorization(allow => [allow.authenticated()])
    .handler(a.handler.function(setExclusions)),

  runDraw: a
    .mutation()
    .arguments({ groupId: a.string().required() })
    .returns(a.string())
    .authorization(allow => [allow.authenticated()])
    .handler(a.handler.function(runDraw)),

  getMyAssignment: a
    .query()
    .arguments({ groupId: a.string().required() })
    .returns(a.ref("MyAssignmentResult"))
    .authorization(allow => [allow.authenticated()])
    .handler(a.handler.function(getMyAssignment)),

  handleDropout: a
    .mutation()
    .arguments({
      groupId: a.string().required(),
      dropoutUserId: a.string().required(),
    })
    .returns(a.string())
    .authorization(allow => [allow.authenticated()])
    .handler(a.handler.function(handleDropout)),
}).authorization(allow => [
  allow.resource(runDraw),
  allow.resource(createGroup),
  allow.resource(joinGroup),
  allow.resource(setExclusions),
  allow.resource(getMyAssignment),
  allow.resource(handleDropout),
]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: "userPool" },
});
