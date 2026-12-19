# Secret Santa, Sorted

Run a private Secret Santa gift exchange with off-limits pairs (like couples) and minimal-shift dropout repair—without leaking assignments, even to the organizer.

## Problem

- **Off-limits pairs:** Naive shuffle-and-retry fails or loops when constraints are tight.
- **Privacy & dropouts:** Organizers often see every pairing, and late dropouts usually force a full redraw that disrupts everyone.

## Architecture

```mermaid
flowchart LR
  UI["React App (Vite)"] --> Auth["Amazon Cognito"]
  UI --> API["AWS AppSync (GraphQL)"]
  API --> Lambda["AWS Lambda (Draw / Repair / Reveal)"]
  Lambda --> DDB["Amazon DynamoDB"]
  Lambda -. "Lambda-only (IAM)" .-> Assign["Assignment Table (blocked from browser)"]
```

- **Auth:** Cognito User Pool (email sign-in).
- **Data:** `Group`, `Member`, `Wishlist` (owner-only client access), and `Assignment` (`allow.group("internal-only")` blocks all client GraphQL reads/writes; only Lambdas access it via IAM).
- **Matcher (`amplify/functions/shared/matcher.ts`):** Randomized augmenting-path search (`draw`) and minimal-shift repair (`repair`) that tries free receivers first and notifies only givers whose recipient changed.

## Privacy Guarantees & Honest Limitations

- **Guarantees:**
  - `Assignment` is unreachable from the browser (`allow.group("internal-only")`).
  - `getMyAssignment` derives the caller from the Cognito `sub` token, never from request parameters.
  - `runDraw` and `handleDropout` verify the caller is the group's organizer and return only counts, never pairs.
  - Lambdas never log giver/receiver pairs.
- **Honest Limitations (v1):**
  - The AWS account / server operator can inspect the DynamoDB `Assignment` table directly.
  - Any authenticated user can read a group's `inviteCode` and `forbidden` exclusions list.

## Verification

- **Unit tests (`npm test`):** 6/6 tests passing in `amplify/functions/shared/matcher.test.ts` (300 random constraint runs, impossible draw detection, mutual-draw dropout repair, impossible repair detection, and minimal-change notification checks).
- **Type check (`npx tsc -b`):** Clean pass.

## Local Development

```bash
npm install
npx ampx sandbox      # deploys backend & generates amplify_outputs.json
npm run dev           # starts Vite dev server
npm test              # runs Vitest unit tests
```

## Deploying to AWS Amplify Hosting

1. Push this repository to GitHub (`amplify_outputs.json` is gitignored).
2. In the AWS Console (same region as your backend, e.g. `ap-southeast-2`), open **AWS Amplify → Create new app → GitHub** and select the `main` branch.
3. Amplify uses `amplify.yml` to deploy the Gen 2 backend and Vite frontend.
