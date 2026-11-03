# 3-Week Backend Drill Plan: TaskFlow and E-commerce API

*One concept and one break-it drill per day, tied to your own code*

## How this plan works

- **Daily routine (about 60 minutes):** 10 min to read the concept (what it is, why it exists, what it costs) · 25 min break-it drill · 10 min to write the failing test and the fix · 10 min to explain it out loud · 5 min to write five lines in that concept’s `docs/` file.
- **Break-it drill:** work on a branch named `drill/<topic>`. Deliberately remove or weaken a safeguard, reproduce the bug with a test or a script, then fix it. Never merge the broken version. “I broke it, here’s how I found it, here’s the fix” is your best interview story.
- **Every day ends with a test.** If you can’t write a test that fails before the fix and passes after, you haven’t fully understood the bug yet.
- **Adapt the names.** I can’t see your code, so I name areas (the limiter, the worker), not files. ✏️ marks things that depend on how you built it.
- **Day 7, 14, and 21 are mock tickets.** A 45-minute simulated interview: read a bug ticket and a short md file, find the code, state a hypothesis, give an AI agent one specific instruction, and review its diff. Say your reasoning out loud. You can ask me to write the ticket and md file, or have a friend do it.
- **Outreach runs in parallel.** Don’t wait for the 3 weeks. Week 1: package the modules and write the docs. Week 2: record the Loom and send your first 10 emails. Week 3: follow up and send 10 more.

## Week 1: Reliability and correctness

### Day 1: Rate limiting algorithms

- **Concept:** fixed window vs sliding window vs token bucket. Why a token bucket allows bursts but holds a steady average, and the boundary-burst flaw of fixed windows.
- **Open:** the e-commerce token bucket; TaskFlow’s Fastify rate-limit settings (global 100/min, login 5/min).
- **Break it:** on a branch, swap in a fixed-window counter. Send 20 requests at the end of one window and 20 at the start of the next, and show the client got double the limit through. Run the same script against the token bucket.
- **Done when:** a test shows the boundary burst, and you can explain in 60 seconds why you chose a token bucket.

### Day 2: Atomicity and race conditions

- **Concept:** read-modify-write races; why a Lua script (or any atomic operation) matters.
- **Open:** the e-commerce limiter and its Lua script.
- **Break it:** replace the script with separate GET and SET calls. Fire 100 parallel requests (Promise.all or autocannon) and count how many pass; it will exceed capacity. Restore the script and re-run.
- **Done when:** a test fails with the non-atomic version and passes with the atomic one, and your numbers are in the results table of `docs/rate-limiting.md`.

### Day 3: Rate limiting across multiple servers

- **Concept:** in-memory counters are per process, so N servers means N times the limit; shared state in Redis fixes it.
- **Open:** TaskFlow’s rate-limit plugin config and your Docker Compose file.
- **Break it:** run two API instances. If the plugin uses its default in-memory store, show the login limit effectively doubles (10 per minute instead of 5). Then point it at the Redis store and show the limit is shared. ✏️ If you already use Redis, remove it first to see the problem.
- **Done when:** a test or script proves the limit holds across both instances.

### Day 4: Idempotency

- **Concept:** why retries and double-clicks create duplicate orders, and how idempotency keys make repeats safe.
- **Open:** the e-commerce idempotency layer on `POST /orders`.
- **Break it:** disable the key check. Send the same request twice, once sequentially and once in parallel, and show two orders created. Restore it, then send the same key with a different body and confirm you get a `422`.
- **Done when:** a test table covers: same key and body, same key with a different body, and parallel requests.

### Day 5: Duplicate entries and unique indexes

- **Concept:** check-then-insert races; why the database must enforce uniqueness, not just application code.
- **Open:** TaskFlow registration (unique email) and project invites ✏️; the e-commerce unique key on orders.
- **Break it:** drop the unique index. Fire two parallel register requests with the same email and show two users created. Restore the index and handle MongoDB’s duplicate-key error (E11000) by returning a `409`.
- **Done when:** a parallel-request test passes, and you can explain why the unique index is the real safeguard.

### Day 6: Queues, retries, backoff, and the dead-letter queue

- **Concept:** why work runs in a queue, why backoff beats immediate retries, and what a DLQ is for.
- **Open:** the e-commerce BullMQ queue and worker.
- **Break it:** make the handler throw. Set attempts to 1 and show the job fails with no retry. Set attempts to 5 with no backoff and show the retries hammering the service in the logs. Add exponential backoff and confirm the job lands in the DLQ after the last attempt.
- **Done when:** a test proves retry timing and DLQ placement.

### Day 7: Mock ticket 1

- **Pick one:** “Users can exceed the login limit when two servers run” or “Customers are charged twice on retry.”
- Work it end to end: reproduce, locate the code, hypothesis, failing test, instruction to the AI agent, review the diff, run the tests. Record yourself.

## Week 2: Failure handling, performance, and authentication

### Day 8: Stalled jobs and graceful shutdown

- **Concept:** a crashed worker means a job can run twice, so handlers must be safe to repeat.
- **Open:** the e-commerce worker and TaskFlow’s email and reminder worker.
- **Break it:** kill the worker with `kill -9` mid-job and watch the stalled job get retried. Make the handler non-idempotent and show a duplicate email. Add a “was this already sent?” check. Then send SIGTERM and show `worker.close()` lets the active job finish.
- **Done when:** a test proves a repeated job does not repeat its side effect.

### Day 9: Locks and hangs (the “deadlock” bug)

- **Concept:** in Node, a “deadlock” usually means a lock that is never released, or a promise that never resolves.
- **Open:** any Redis lock or `await` chain in the worker or request path ✏️.
- **Break it:** wrap a handler in a Redis `SET NX` lock with no expiry, throw inside it, and show every later request waiting forever. Fix with a TTL and `try/finally` release. Then create a promise that never resolves and add a timeout (`Promise.race` or `AbortSignal`).
- **Done when:** a test shows a crash inside the lock no longer blocks later requests.

### Day 10: Caching and invalidation

- **Concept:** cache-aside, TTL, and the stale-data bug when invalidation is missed.
- **Open:** TaskFlow’s Redis cache (1-hour TTL).
- **Break it:** remove the invalidation on task update and show a stale read. Restore it. Then set the TTL to 5 seconds and observe the tradeoff, measuring latency on a hit versus a miss.
- **Done when:** a test proves an update is visible on the next read, and you have a hit/miss latency note.

### Day 11: Cache stampede and Redis-down behavior

- **Concept:** what happens when a hot key expires or the cache disappears; fail-open vs fail-closed.
- **Open:** TaskFlow cache code and the e-commerce limiter.
- **Break it:** stop the Redis container and see what the API does (crash, hang, or error). Add a timeout and a fallback to MongoDB. Then expire a hot key, fire 50 concurrent requests, and count database queries; reduce them by sharing one in-flight request.
- **Done when:** a test shows the API still responds with Redis down, and you have written down your fail-open or fail-closed choice per route.

### Day 12: Indexing, N+1 queries, and pagination

- **Concept:** why queries get slow, how to read `explain()`, and why you paginate.
- **Open:** TaskFlow task list queries and the e-commerce aggregation pipelines ✏️.
- **Break it:** seed 100k documents and remove an index. Run `explain('executionStats')` and show a collection scan with its timing, then add the index and compare. Create an N+1 by looping and querying, then fix it with one query. Add limit-based or cursor pagination.
- **Done when:** before-and-after `explain` numbers are in your docs.

### Day 13: Authentication: JWT, refresh tokens, and lockout

- **Concept:** why access tokens are short-lived, why the refresh token is HTTP-only, and what lockout protects.
- **Open:** TaskFlow auth routes and middleware.
- **Break it:** remove the lockout and run a small brute-force script against one account to show it works. Restore it and test the 15-minute lockout after 5 failures. Then write down what you can’t do today (for example, revoke a refresh token instantly ✏️) and how you would.
- **Done when:** a lockout test passes, and your README limitations section is updated.

### Day 14: Mock ticket 2

- **Pick one:** “Emails are sent twice after a worker restart” or “The app hangs under load.”
- Same routine as Day 7. Record yourself and compare with Day 7.

## Week 3: Authorization, scale, and operations

### Day 15: Authorization: RBAC and IDOR

- **Concept:** a role says what kind of action is allowed; ownership says whether it applies to this item.
- **Open:** TaskFlow’s four-role middleware and the e-commerce order routes.
- **Break it:** remove the ownership check on `GET /orders/:id`, log in as user B, and fetch user A’s order. Restore it. Then write tests that call each protected route as Owner, Admin, Member, Viewer, and anonymous.
- **Done when:** a role-by-action table with passing tests is in your docs.

### Day 16: Injection and XSS

- **Concept:** why runtime validation and sanitization both matter.
- **Open:** TaskFlow’s `sanitize-html` hook and Zod schemas.
- **Break it:** disable the sanitize hook and save a task title containing a script tag; check how it renders in the UI and in the Handlebars email template. Turn off Zod on login and send `{ "$gt": "" }`-style objects where strings are expected, to see NoSQL injection. Re-enable both.
- **Done when:** tests prove the malicious input is rejected or neutralized.

### Day 17: WebSockets and scaling

- **Concept:** rooms are per process, so several servers need a shared adapter; sockets need authorization too.
- **Open:** TaskFlow’s Socket.io setup.
- **Break it:** run two API instances and connect clients to different ones; show an update on one does not reach the other. Add the Redis adapter. Then try joining a room for a project you don’t belong to and add a membership check. Refetch data on reconnect.
- **Done when:** both fixes are tested, and the “one instance for now” limitation is documented if you skip the adapter.

### Day 18: Horizontal scaling and statelessness

- **Concept:** servers must be stateless to scale; list everything stored in process memory.
- **Open:** your Docker Compose setup for both projects.
- **Break it:** put nginx in front of two API instances and audit for in-memory state (counters, caches, sessions, socket rooms). Find what breaks when requests alternate between instances.
- **Done when:** you have a short written list: what is shared, what is not, and what you would change.

### Day 19: Observability

- **Concept:** logs, health checks, and metrics are how you diagnose production problems.
- **Open:** your logging setup and any health endpoint ✏️.
- **Break it:** make Redis slow or stop it, then diagnose using only your logs. Whatever you couldn’t see, add: a request ID on every log line, `/health` and `/ready` endpoints, and counters for 429s, queue size, and DLQ size.
- **Done when:** you can state the cause of an induced failure within two minutes from logs alone.

### Day 20: Docker and CI

- **Concept:** tests that run on every push, and a setup anyone can run.
- **Open:** your Dockerfiles and test scripts.
- **Break it:** add a GitHub Actions workflow that runs Jest with MongoDB and Redis service containers. Break a test on a branch and watch CI fail. Then clone your repo fresh and run `docker compose up` to check the README quick start works.
- **Done when:** a CI badge is in the README and the fresh-clone run succeeds.

### Day 21: Final mock

- **Do:** one full bug ticket with the AI agent, then two system design questions out loud: “Design rate limiting for 10 servers” and “Design the reminder system.” Record yourself.
- **Wrap up:** update each project’s limitations section, re-check every README claim against your code, and send your next batch of outreach.

## Talk-only topics (10 minutes each, no drill)

- SQL vs NoSQL and when transactions matter.
- REST status codes and API design basics (401, 403, 404, 409, 422, 429).
- A plain-language version of consistency tradeoffs.

For each, be ready to answer: what is it, why use it, what does it cost?

