# Main flows

## Quote request lifecycle (`quotes.status`)

```mermaid
stateDiagram-v2
    [*] --> requested: Client submits form
    requested --> in_review: Dispatcher "review"
    in_review --> quoted: Dispatcher sends quote (email OK)
    quoted --> quoted: New revision sent (old one superseded)
    quoted --> approved: Client approves
    quoted --> declined: Client declines
    quoted --> expired: expires_at passed
    approved --> confirmed: Dispatcher confirms aircraft + operational approval
    confirmed --> completed: Flight legs recorded (Flights screen)
    confirmed --> closed: Dispatcher cancels the booking (frees the helicopter time)
    requested --> closed: Dispatcher "close"
    in_review --> closed
    quoted --> closed
    approved --> closed
    declined --> closed
    expired --> closed
    completed --> [*]
    closed --> [*]
```

The table of allowed moves, and who may cause each (client, dispatcher, system), is `lib/quote-state.ts`. Migration 0010 stores the same pairs in `quote_status_transitions` and a trigger refuses any other status change, so a bug or a manual query cannot, for example, reopen a closed request or close a confirmed booking. `tests/quote-state.test.mjs` fails if code and database differ. Every change is made through `lib/quote-workflow.ts`, one transaction that first locks the request row.

Every transition writes a `quote_status_history` row. Staff actions also write `admin_audit_log`. Sending another price keeps a quoted request quoted and writes a "quoted to quoted" history row for the new revision.

## Quote revision lifecycle (`quote_revisions.status`)

```mermaid
stateDiagram-v2
    [*] --> draft: Dispatcher submits quote
    draft --> sent: Email delivered, request still open
    draft --> [*]: Email failed (the draft is deleted)
    draft --> superseded: Request changed while the email was sent
    sent --> superseded: Newer revision sent
    sent --> approved: Client approves
    sent --> declined: Client declines
    sent --> expired: expires_at passed
```

Expiry is applied lazily: when a dispatcher loads `GET /api/admin/quotes` or a client opens or answers the link, always judged by the database clock inside the same transaction. There is no background job for it. A request has at most one `sent` revision (a unique index).

## 1. Client submits a flight request

```mermaid
sequenceDiagram
    actor C as Client
    participant F as Quote form
    participant API as POST /api/quote
    participant TS as Turnstile
    participant DB as Postgres
    participant NQ as Notification queue

    C->>F: Fill form
    F->>API: JSON + idempotencyKey + Turnstile token
    API->>API: Rate limit, size, honeypot, zod validation
    API->>TS: siteverify(token)
    TS-->>API: success
    API->>DB: Find quote by idempotencyKey
    alt new key
        API->>DB: BEGIN; INSERT quotes; INSERT status_history; COMMIT
    else same key, same data
        Note over API: Reuse existing quote id
    else same key, different data
        API-->>F: 409 idempotency_conflict
    end
    API->>NQ: notifyStaff(request_received)
    Note over NQ: Saved in notification_outbox first, then sent to each recipient<br/>(SMS / email / Telegram). A failure is retried with growing delays;<br/>a failed SMS also goes out by email; the same alert is never sent twice.
    API-->>F: 200 { ok, id } (the request is saved whatever happens to the alert)
    Note over API,F: 503 notification_not_configured only when nobody is set up to receive alerts
```

Details of the queue, retries and the SMS channel: [notifications.md](notifications.md).

## 2. Dispatcher sends a quote

```mermaid
sequenceDiagram
    actor D as Dispatcher
    participant API as POST /api/admin/quotes
    participant DB as Postgres
    participant RS as Resend
    actor C as Client

    D->>API: { id, amount, currency, terms, expiresAt }
    Note over API,DB: Step 1, one transaction with the request row locked
    API->>DB: Lock request; must be in_review/quoted and have an email
    API->>DB: INSERT quote_revisions (draft, next number, token hash)
    API->>RS: Step 2: email the client with link #token (never stored or queued)
    API->>DB: Log the attempt (quote_notification_attempts)
    alt email failed
        API->>DB: DELETE the draft nobody has seen
        API-->>D: 502 nothing was sent, try again
    else email sent
        Note over API,DB: Step 3, one transaction with the request row locked
        API->>DB: Lock request
        alt request is still in_review/quoted
            API->>DB: older sent → superseded; draft → sent
            API->>DB: in_review → quoted (a new revision of a quoted request stays quoted)
            API->>DB: status_history + audit_log
            API-->>D: 200 { revision }
            RS->>C: Quote email
        else the client answered or staff closed it meanwhile
            API->>DB: draft → superseded (the link just emailed is dead)
            API-->>D: 409 refresh before contacting the client
        end
    end
```

Two dispatchers sending at once get different revision numbers (the lock), and the database allows only one `sent` revision per request.

## 3. Client approves or declines

```mermaid
sequenceDiagram
    actor C as Client
    participant P as /{locale}/quote/response#token
    participant API as POST /api/quote/decision
    participant DB as Postgres

    C->>P: Open email link
    P->>API: { token, action: "view" }
    API->>DB: Find revision by SHA-256(token), lock its request
    alt past its time (checked with the database clock)
        API->>DB: revision + quote → expired (once)
        API-->>P: 410 expired (every time the link is opened)
    else valid
        API-->>P: Quote details
    end
    C->>P: Approve / Decline
    P->>API: { token, action }
    API->>DB: BEGIN; lock the request row
    Note over API,DB: Only the open revision of a quoted request can be answered,<br/>so a second click, a decline at the same moment, an older link<br/>or a closed request all get 409 answered.
    API->>DB: revision sent → approved/declined; quote quoted → approved/declined; status_history
    API->>DB: COMMIT
    API-->>P: 200 or 409 answered
    API->>API: notifyStaff(client_approved / client_declined): queued with retry
```

## 4. Dispatcher confirms the flight

```mermaid
sequenceDiagram
    actor D as Dispatcher
    participant API as PATCH /api/admin/quotes
    participant DB as Postgres

    D->>API: { action: confirm, id, aircraftId, operationalApproval: true, note }
    API->>DB: Quote must be approved
    API->>DB: Aircraft published, not placeholder, verified, seats ≥ passengers
    API->>DB: BEGIN; quote → confirmed (+ aircraft, approver, time); history; audit; COMMIT
    API->>API: notifyClient (email) + notifyStaff(flight_confirmed): queued with retry, logged
    API-->>D: { ok, status: confirmed, notificationPending }
```

Confirmation is a human attestation. The app does not check crew, maintenance, airspace, weather or aircraft availability.

## 5. Editor changes content

```mermaid
sequenceDiagram
    actor E as Editor
    participant UI as AdminDashboard
    participant API as /api/admin/{content,photos,aircraft,destinations,prices}
    participant DB as Postgres
    participant N as Next.js cache

    E->>UI: Edit and save
    opt new photo
        UI->>UI: Resize in browser
        UI->>API: POST /api/admin/media (file)
        API-->>UI: { key: uploads/uuid.jpg }
    end
    UI->>API: PUT/POST item
    API->>DB: Read current row (before)
    API->>DB: BEGIN; upsert row; INSERT content_revisions {before, after}; COMMIT
    API->>N: revalidatePath(affected pages)
    API-->>UI: { ok }
```

## 6. Restore a previous version

```mermaid
flowchart LR
    A["GET /api/admin/history?type&id"] --> B[Last 20 revisions]
    B --> C["POST /api/admin/history<br/>{restore, entityType, entityId, revisionId}"]
    C --> D["Write revision.before back to the table"]
    D --> E["New content_revisions row<br/>(restore is itself undoable)"]
    E --> F[revalidatePath]
```
