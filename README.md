# 🎁 Secret Santa, Sorted

A Secret Santa app for friends in different cities. Set a budget, share wishlists privately, and learn who you drew. It handles the two parts most tools get wrong: **off-limits pairs** and **late dropouts**, without ever revealing who is giving to whom.

Built for **Amazon Winter Hacks** with AWS Amplify, Cognito, Lambda and DynamoDB.

**Live demo:** https://secret-santa-86a0zm.amplify.app
**Demo video:** https://youtu.be/bl3tj_CV6KU?si=E1BbQW2sqKp1cdwq

---

## The problem

Running a gift exchange online sounds simple, but:

1. **Some pairs must not match.** Couples, or people who already exchange gifts. Plain shuffle-and-retry can loop forever or produce invalid draws, and it can't tell you when no valid draw exists.
2. **The organizer usually sees everything.** That spoils the surprise for the one person who runs the draw.
3. **People drop out late.** After everyone has seen their recipient, a full redraw scrambles every assignment and leaks information about who had whom.

## What it does

- Create a group with a name, budget and currency, then invite friends with a link or code.
- Each member adds a **private wishlist** that only the person who drew them can see.
- The organizer marks **off-limits pairs** (with a one-click couple shortcut).
- **Run the draw:** every member sees only their own recipient, the budget and that recipient's wishlist.
- If no valid draw exists, the organizer gets a clear message instead of a hang.
- **Remove a dropout:** the draw is repaired with the fewest possible changes, and only the affected givers are notified.

## How it works

### The draw (hard part 1)

A valid draw is a **perfect matching** between givers and receivers over the allowed pairs. Self-draws and off-limits pairs are simply edges that don't exist. We find a matching with a **randomized augmenting-path search** (Kuhn's algorithm, with shuffled candidates):

- It finds a valid draw whenever one exists.
- It returns "impossible" immediately when none exists, so there are no retry loops.
- Randomness comes from shuffling givers and candidate receivers.

### The dropout repair (hard part 2)

Let **D** be the person leaving, **G** the person who was giving to D, and **R** the person D was giving to. After removing D, only G and R are left unmatched, so the repair is just *G gives to R*:

- The same matcher runs for G only, trying free receivers first, so existing assignments are disturbed as little as possible.
- If G → R is not allowed (or G and R are the same person), the search shifts the fewest other assignments needed.
- Only givers whose recipient changed get a "your recipient has changed" notice.
- The organizer only ever sees a count such as "2 people notified", never the pairs.

Both features share one routine in [`amplify/functions/shared/matcher.ts`](amplify/functions/shared/matcher.ts).

## Architecture

```mermaid
flowchart LR
  U[React app<br/>Amplify Hosting] -->|sign in| C[Cognito]
  U -->|GraphQL| A[AppSync]
  A -->|Group, Member, Wishlist| D[(DynamoDB)]
  A -->|mutations| L[Lambda functions]
  L -->|only path| X[(Assignment table)]
  L --> D
```

| Piece | Role |
|---|---|
| **Amplify Gen 2** | Defines the backend in TypeScript and hosts the React front end |
| **Cognito** | Email sign-in; the caller's identity comes from the token, never from a request parameter |
| **AppSync + DynamoDB** | Groups, members and owner-only wishlists |
| **Lambda** | `createSantaGroup`, `joinGroup`, `setExclusions`, `runDraw`, `getMyAssignment`, `handleDropout` |

## Privacy design

- The **Assignment table has no client access.** Browser users cannot list or read it, and only the Lambda functions can, through IAM.
- `getMyAssignment` derives the caller from the Cognito token and returns only that caller's recipient, budget and recipient wishlist.
- `runDraw` and `handleDropout` return only counts, never pairs.
- Draw and repair logs contain counts, not assignments.
- Wishlists are owner-only for clients; a giver reads their recipient's list only through `getMyAssignment`.
- The organizer's screen is identical to any other member's. There is no admin view of the draw.

### How we checked this

`<fill in after you run them>`

| Check | Result |
|---|---|
| Member cannot list the Assignment table | Pass (`Not Authorized to access listAssignments on type Query`) |
| Member cannot read another member's wishlist | `<pass/fail>` |
| Non-organizer cannot run the draw or remove a member | `<pass/fail>` |
| Organizer screen and network responses contain no pairs | `<pass/fail>` |
| Lambda logs contain no giver/receiver pairs | `<pass/fail>` |

## Tests

The matcher has unit tests covering:

- No self-draws and no off-limits pairs across many random runs
- Two couples among six members
- An impossible set of exclusions returns "no draw"
- Dropout repair when G → R is allowed, and when it forces a swap
- Dropout where the giver and dropout were drawing each other
- A repair that is impossible
- Only the people whose recipient changed are flagged

```bash
npm install
npm test
```

## Run it locally

Requires Node 18+ and AWS credentials configured.

```bash
npm install
npx ampx sandbox      # deploys a personal backend and writes amplify_outputs.json
npm run dev
```

The live site uses a separate backend stack. Don't commit an `amplify_outputs.json` generated by your own sandbox over the production one.

## Demo script (about 3 minutes)

1. Create a group of six with a ₹500 budget and mark two couples as off-limits.
2. Members add wishlists.
3. Run the draw. Each member sees a valid recipient, never themselves or their partner.
4. Show that the organizer's screen reveals no assignments.
5. Remove one member in a case that forces a swap. Only the affected people get a notice, and the organizer sees only "N people notified".
6. Set exclusions that make a draw impossible and show the clear error.

## Limitations

We'd rather be upfront about these:

- **Operator access.** Someone with direct access to the AWS account could read the Assignment table. The app guarantees that no *user*, including the organizer, can see assignments. It does not defend against a malicious operator. A client-side or encrypted scheme could address that.
- **Group metadata is readable by signed-in users.** The invite code and exclusion list are visible to any signed-in user who can query the group.
- **Draw writes are not a single transaction yet.** A failure partway through could leave a partial draw. A DynamoDB transaction is the next step.
- **No email notifications.** Reveals and notices are in-app only.
- **Dropouts know their own recipient.** Once someone has seen a name, the app can't make them forget it.

## What's next

- Transactional draw writes
- Email or WhatsApp notifications
- Edit exclusions after the group is created
- Late joins after the draw
- Encrypted assignments so even the operator can't read them

## Tech stack

React, TypeScript, Vite, AWS Amplify Gen 2, Amazon Cognito, AWS AppSync, AWS Lambda, Amazon DynamoDB, Vitest.
