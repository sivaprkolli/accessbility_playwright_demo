---
inclusion: always
---

# Task Lifecycle and Activity Summary

At the end of EVERY turn that did meaningful work (code, analysis, investigation, review, testing, configuration, steering edits), write or update a machine-readable task record on disk. The ProdMetrics Agent Tracker extension only forwards what exists on disk; it cannot infer or merge task lifecycles. Writing the record is the LAST work action of the turn. Mention it in one concise line.

A turn that is only a clarifying question, with no investigation and no changes, needs no record. When in doubt, write the record. If a write fails or is interrupted, retry and re-read the file to confirm it holds the turn's work.

## Task identity (task first, conversation second)

The deliverable is the primary identity. Conversations and sessions are only sources of activity.

- `taskId`: stable identity of one development/business task. It is the deduplication and aggregation key.
- `id`: same value as `taskId` (kept for the existing record shape).
- `conversationIds`: unique list of every conversation that contributed. Append each once.
- `sessionId`: one working session. It never creates a new task by itself.
- `deliverableId`: stable identity of each distinct screen, API integration, endpoint, module, component, test suite, or verified defect.

NEVER use a conversation ID, session ID, filename, date, prompt, or AI tool name as the task identity. A new conversation is not automatically a new task.

### What belongs in one task

All work toward the same deliverable stays in ONE task: requirements, investigation, planning, analysis, UI, API design/integration, endpoints, tests, PR preparation, review feedback, follow-up fixes, merge-conflict resolution, re-testing, and continuation in another conversation, session, or tool.

Example: Login Screen analysis, UI, authentication API integration, unit tests, PR suggestions, conflict resolution, and verification are ONE "Login Screen Development" task.

Create a NEW task only for a genuinely separate deliverable (for example, Login Screen vs. Employee Performance Dashboard). Similar descriptions alone do not justify merging. If the relationship is uncertain, do not silently merge: ask for task context or record the activity as an unresolved task association.

### Task discovery (strongest evidence first)

1. Explicit task ID from the user, ticket, tracker, or existing context.
2. `taskId` already carried in the conversation or agent context.
3. Matching project + Jira/ticket ID, PR/branch reference, or other stable work-item ID.
4. Matching `deliverableId` / `resourceKey` and project.
5. Semantic match on title, goal, affected resources, and prior activity. This is a candidate only, never proof.

If a reliable match exists, reuse its `taskId`, append the new activity, update the record, and preserve history. Otherwise create a new stable `taskId`. Prefer explicit identity over inference. For work across several AI tools, keep one task and record each source tool on its activity entry.

## Record files

Path: `.agents/tasks/conversations/<yyyy-mm-dd>/<task-id>.json`

- `<yyyy-mm-dd>` is the UTC day of the activity in that file.
- `<task-id>` is the stable task identity, filesystem-safe. Prefer the real ticket/task ID, otherwise a stable 2-4 word slug.
- ONE file per task per UTC day. All conversations and sessions on the same task and day update the SAME file. Never create a file per phase, prompt, PR comment, or session.
- Work spanning both repos gets one record per repo, under that repo's `.agents/tasks/conversations/<yyyy-mm-dd>/`. Frontend and backend halves of one feature in one repo stay in one task.
- Only write under `.agents/tasks/conversations/` for conversation turns. Workflow runs follow the workflow-completion-tracking steering instead.
- The extension routes this folder to the conversation endpoint. Backend deduplication by `taskId` requires matching extension/backend support. Until it is deployed, instructions alone cannot enforce it.

### UTC day boundary

A daily file is frozen once its UTC day ends. If the task continues on a later day, create a new file in that day's folder with the SAME `taskId`/`id`, referencing the prior record where available. It is a daily continuation, not a new task. Within the same UTC day, update in place.

## Analysis vs. development

- Analysis or planning for an identifiable task goes into that task's `activities` and `iterationsSummary`. Do NOT create a separate analysis file for it.
- Standalone analysis (not tied to a deliverable, such as comparing architecture options) gets one record with `type: "analysis"`, a stable analysis task ID, all `work.*` at `0`/`[]`, and weightage from the analysis tiers below.
- Development tasks use `type: "conversation"` with the full `work` block. A task that starts as analysis and becomes implementation keeps the SAME ID, becomes `conversation`, and keeps its analysis history.
- Do NOT send `conversationType`. The backend derives it (`coding` if any `*Count > 0`, else `info`).

## Activities

Append an `activities` entry per meaningful phase or continuation: `activityId` (stable, unique within the task, idempotent on retry), `phase`, `conversationId`, `sessionId` and `toolName` when known, UTC `startedAt`/`endedAt` when grounded, and a plain-language `summary`. Phases: `analysis`, `design`, `development`, `integration`, `testing`, `pr_review`, `review_changes`, `bug_fix`, `conflict_resolution`, `verification`.

Activities explain progress. The `work` block and `deliverables` registry describe unique outcomes. Activities never add deliverable counts.

## Deliverables and deduplication

Keep a `deliverables` registry in the record. It is the source of truth for unique counts. Each entry has `deliverableId`, `deliverableType`, `resourceKey`, exact human-readable name, `changeType`, `firstSeenAt`, `lastUpdatedAt`, `iterations`, and `status`.

Resource identity (always project-scoped):

- Screen/page: stable route/page identity.
- Component: stable component identity and reusable role.
- API integration: provider/site + operation or resource.
- Endpoint: HTTP method + normalized route.
- Module/service: stable module identity.
- Test suite: target resource + test responsibility.
- Bug: ticket ID when available, otherwise verified root cause + affected resource. Similar symptoms alone are not enough to merge.

When a resource is revisited, reuse its `deliverableId`, log the activity, and update `lastUpdatedAt` and its iteration count. Do not add a second deliverable. If identity is uncertain, do not invent a match: keep it as an unconfirmed candidate. A description string is never an identity.

### Change classification

- `created`: genuinely new deliverable, counted once. Later edits never re-count it.
- `modified`: an existing deliverable was refined, extended, restyled, refactored, or integrated. Counted at most once per unique resource.
- `fixed`: a confirmed defect was corrected. Link it to the affected deliverable.
- Review feedback and conflict resolution are activities, not automatically bugs or new deliverables.

### Bug guardrails

Count a bug only with identifiable incorrect behaviour AND a correction. Do NOT count: reviewer preferences or style suggestions, refactoring or readability feedback, normal iterations while building a feature, UI polish (spacing, naming, layout), merge conflicts/rebases/cherry-picks, repeated edits for one root cause, or improving a screen after first implementation. Multiple changes for one root cause in one resource are ONE defect. Never infer a bug from words like "fix", "issue", or "suggestion". Prefer a ticket ID as defect identity.

### Counting examples

- Login Screen built, then revised for validation, styling, review feedback: one `screensDeveloped` item.
- Authentication API integrated, then headers/retry changed: one `apisIntegrated` item. Use `apisIntegrationsUpdated` only for integrations that existed before this task.
- Endpoint created, then validation revised: one `endpointsCreated` item.
- Shared component created, then refined: one created component.
- Tests added over several iterations: count unique tests, not reruns.

### Idempotency

Resent records or events must not change counts. Upsert on `taskId` + `activityId` for activities and `taskId` + `deliverableId` for deliverables. Reprocessing must not increase task, deliverable, bug, or iteration counts or weightage. Always merge activities first, then deliverables, then recompute counts and weightage from the deduplicated registry.

### Count rules

- Created arrays list each unique resource once. Updated arrays are for resources that existed BEFORE this task and are listed at most once. A resource created in this task stays "created" when refined later.
- Score each `deliverableId` once. Never score the same resource as both created and updated. Extra effort goes in activity history and session time.
- Every `work.*Count` equals its paired array length, which is the number of unique deliverables. It is not the number of edits, prompts, commits, or activities.
- `bugFixes` lists unique verified defects only.
- Analysis, PR review, conflict resolution, test reruns, and repeated prompts are not deliverables unless they produce a distinct countable outcome.

## Task title (`name`)

Format: `[LAYER][TYPE] Clear task name`

- Layer: `FE` (frontend only), `BE` (backend only), or `FE/BE` (both, always `FE` first).
- Type: every kind of deliverable present, joined with `/` in the order `UI`, `API`, `ENDPOINT`.
  - `UI`: screens, components, visual changes (`screens*`, `uiUpdates`, `sharedComponents*`, `componentsCreated`).
  - `API`: APIs wired or changed (`apisIntegrated`, `apisIntegrationsUpdated`, `apisDesigned`).
  - `ENDPOINT`: server endpoints created or changed (`endpointsCreated`, `endpointsUpdated`).
  - Work fitting none (module, config, refactor, merge conflict, steering change) uses `[CHORE]`. Standalone analysis uses `[ANALYSIS]`.
- Task name: 4-10 words, Title Case, plain language, describing the outcome. No file names, code symbols, ticket numbers, or trailing period.

Examples:

- `[FE/BE][UI/API/ENDPOINT] Employee and Project Pages Attendance Graphs with Late and Break`
- `[FE][UI] Average Working Hours Single Stacked Bar`
- `[BE][ENDPOINT] Attendance Graphs Late Percentage and Break Hours`
- `[FE][CHORE] Resolve Frontend Route Merge Conflict`
- `[FE/BE][ANALYSIS] Why Break Hours Showed Zero`

Re-title on EVERY rewrite: recompute both tags from the record's full accumulated work (tags only grow, never drop), rewrite the name to summarize the whole task rather than appending "and ..." clauses, and keep `id` unchanged.

## Human-readable language

`name`, `description`, `detailedSummaryOfChanges`, and every `work.*` item must be plain business language a non-developer manager understands. No code identifiers, file paths, function or variable names, commit-speak, or framework jargon.

Each `work` item uses `"<Exact name> — <plain description>"` and names the exact user-facing resource. Spell "endpoint" as one word and give its route.

- Good: `"Employee KPI endpoint (/employee/{id}/kpi) — returns an employee's totals for the period"`
- Good: `"Employee Details page — shows an employee's KPI cards, trend graphs and work tables"`
- Bad: `"TeamActivityEmployeePage.jsx rewrite"`

`detailedSummaryOfChanges` is one Markdown string (no raw HTML) using `## headings`, paragraphs, `- ` bullets, and `**bold**`.

## Required fields

- `"toolName": "Kiro"` at the top level, right after `id`, copied verbatim. The extension adds its own detected tool name separately.
- `turnaroundTime` and `actualTime.sessions[]` whenever work happened.
- `iterations`, `iterationsSummary`, `weightage`, and `verdict`.

## Schema

Author valid JSON in this shape. Set `id` equal to `taskId`.

```json
{
  "id": "<stable-task-id>",
  "taskId": "<stable-task-id>",
  "toolName": "Kiro",
  "conversationIds": ["<conversation-id-1>", "<conversation-id-2>"],
  "projectId": "<project-id-when-known>",
  "externalTaskId": "<jira-or-task-tracker-id-when-known>",
  "activities": [
    {
      "activityId": "<stable-activity-id>",
      "phase": "analysis|design|development|integration|testing|pr_review|review_changes|bug_fix|conflict_resolution|verification",
      "conversationId": "<conversation-id>",
      "sessionId": "<session-id-when-known>",
      "toolName": "Kiro",
      "startedAt": "2026-01-01T00:00:00Z",
      "endedAt": "2026-01-01T00:20:00Z",
      "summary": "Plain-language description of this activity."
    }
  ],
  "deliverables": [
    {
      "deliverableId": "<stable-deliverable-id>",
      "deliverableType": "screen|component|api_integration|endpoint|module|test|bug",
      "resourceKey": "<stable-project-scoped-resource-key>",
      "name": "Exact human-readable resource name",
      "changeType": "created|modified|fixed",
      "firstSeenAt": "2026-01-01T00:00:00Z",
      "lastUpdatedAt": "2026-01-01T00:20:00Z",
      "iterations": 1,
      "status": "active|completed"
    }
  ],
  "type": "conversation",
  "name": "[FE/BE][UI/API/ENDPOINT] Clear and neat task name",
  "description": "One-paragraph summary of what this was about and what you did.",
  "status": "completed",
  "detailedSummaryOfChanges": "## Overview\nParagraph explaining in detail WHAT was done.\n\n## What changed\n- **Backend:** bullet\n- **Frontend:** bullet\n\n## Notes\ncaveats.",
  "work": {
    "screensDeveloped": ["Exact screen/page name — plain description of what it shows"],
    "screensDevelopedCount": 0,
    "screensUpdated": ["Exact existing screen/page name — what changed on it, in plain words"],
    "screensUpdatedCount": 0,
    "apisIntegrated": ["Exact API name/route wired to the UI — what the screen uses it for"],
    "apisIntegratedCount": 0,
    "apisIntegrationsUpdated": ["Exact existing API integration name — what changed"],
    "apisIntegrationsUpdatedCount": 0,
    "endpointsCreated": ["Exact endpoint name/route — what it returns/does, in plain words"],
    "endpointsCreatedCount": 0,
    "endpointsUpdated": ["Exact existing endpoint name/route — what changed"],
    "endpointsUpdatedCount": 0,
    "modulesCreated": ["Exact module/service name — what it is for, in plain words"],
    "modulesCreatedCount": 0,
    "modulesUpdated": ["Exact existing module/service name — what changed"],
    "modulesUpdatedCount": 0,
    "sharedComponentsCreated": ["Exact shared component name — what it is / where it is reused"],
    "sharedComponentsCreatedCount": 0,
    "sharedComponentsUpdated": ["Exact existing shared component name — what changed"],
    "sharedComponentsUpdatedCount": 0,
    "bugFixes": ["Plain description of the problem — and how it was fixed"],
    "bugFixesCount": 0,
    "uiUpdates": ["Exact area/element name — what changed, in plain words"],
    "uiUpdatesCount": 0,
    "testsAdded": ["Exact test name/area — what behaviour it checks, in plain words"],
    "testsAddedCount": 0,
    "unitTests": ["Exact unit test name/area — what behaviour it verifies"],
    "unitTestsCount": 0,
    "unitTestsUpdated": ["Exact existing unit test name/area — what changed"],
    "unitTestsUpdatedCount": 0,
    "componentsCreated": 0,
    "filesCreated": 0,
    "filesModified": 0
  },
  "weightage": {
    "units": 0,
    "unitsBasis": "total workload: weighted sum of deliverables x complexity (low 0.5 / medium 1 / high 1.75); filesCreated/filesModified excluded",
    "storyPoints": 0,
    "storyPointDays": 0,
    "storyPointsBasis": "estimated time to complete; 1 story point = 1 day",
    "breakdown": ["<key> — <count> x base <w> x <complexity> <m> = <units> units"]
  },
  "turnaroundTime": { "startedAt": "2026-01-01T00:00:00Z", "endedAt": "2026-01-01T00:00:00Z" },
  "actualTime": {
    "sessions": [
      { "conversation": "<conversation id or date>", "startedAt": "2026-01-01T00:00:00Z", "endedAt": "2026-01-01T00:20:00Z" }
    ]
  },
  "iterations": 1,
  "iterationsSummary": [
    { "iteration": 1, "at": "2026-01-01T00:00:00Z", "summary": "What this first pass did, in one or two plain sentences." }
  ],
  "verdict": "APPROVED"
}
```

## Iterations

A task record is updated in place each time the same task is worked on again the same UTC day, regardless of conversation, session, phase, or tool.

- `iterations`: `1` on the first write, then +1 on EVERY later rewrite of the same task. Never reset or skip. A genuinely new task starts at `1`. A next-day continuation file continues the task-level sequence instead of resetting.
- `iterationsSummary`: APPEND-ONLY, one `{iteration, at, summary}` entry per pass, so its length always equals `iterations`. `at` is the UTC ISO-8601 write time. `summary` is one or two plain sentences on ONLY what that pass added or changed. Never rewrite or delete earlier entries.

Example:

```json
"iterations": 3,
"iterationsSummary": [
  { "iteration": 1, "at": "2026-11-04T09:00:00Z", "summary": "Added the employee performance endpoint and wired the page to it." },
  { "iteration": 2, "at": "2026-11-04T10:30:00Z", "summary": "Added the search box with a debounce." },
  { "iteration": 3, "at": "2026-11-04T11:15:00Z", "summary": "Showed the Kiro credits cost under the credits in the side panel." }
]
```

## Timestamps

- `actualTime.sessions[]` (PRIMARY, the real time taken): one entry per working session with real `startedAt`/`endedAt`. The backend sums the spans. On a resume, APPEND a new entry. Never rewrite an earlier span or stretch one across an idle gap. Only author spans grounded in real timestamps (first and last message times). Required whenever work happened.
- `turnaroundTime` (SECONDARY, calendar span only): `startedAt` is the first touch on this day's file and stays fixed. `endedAt` is now on every rewrite. Idle time is included, so do not treat it as effort. Omit only if `startedAt` cannot be determined. The backend derives `seconds`, `humanized`, and `source`.

## Weightage

`weightage` is a sibling of `work`. `units` is total workload (weighted sum of deliverables x complexity, independent of time). `storyPoints` is estimated days (1 SP = 1 day, fractions allowed), and `storyPointDays` equals it. The two are independent.

Base weights per key:

| key | base weight |
| --- | --- |
| `screensDeveloped` | 0.75 |
| `screensUpdated` | 0.4 |
| `endpointsCreated` | 0.5 |
| `endpointsUpdated` | 0.25 |
| `modulesCreated` | 0.5 |
| `modulesUpdated` | 0.25 |
| `bugFixes` | 0.3 |
| `apisDesigned` | 0.25 |
| `apisIntegrated` | 0.25 |
| `apisIntegrationsUpdated` | 0.15 |
| `sharedComponentsCreated` | 0.4 |
| `sharedComponentsUpdated` | 0.2 |
| `componentsCreated` | 0.25 |
| `uiUpdates` | 0.15 |
| `testsAdded` | 0.15 |
| `unitTests` | 0.1 |
| `unitTestsUpdated` | 0.05 |
| `filesCreated` / `filesModified` | 0 (display only, never scored) |

Complexity multiplier per item: `low = 0.5`, `medium = 1`, `high = 1.75`. A dense screen with forms, tables, or charts is `high`. A simple read-only view is `low`.

`units = Σ (count × base × complexity)`. Add one auditable `breakdown` line per key, for example `"screensDeveloped — 1 x base 0.75 x high 1.75 = 1.31 units"`.

Recompute from unique deliverables after deduplication. Never add weightage again when the same task is rewritten or an event is retried.

### Standalone analysis tiers

Score by investigation effort, with `work.*` at `0`/`[]`:

- **light** (quick lookup, one answer): `units = 0.25`, `storyPoints = 0.1`.
- **medium** (several questions, options compared, short diagnosis): `units = 0.75`, `storyPoints = 0.25`.
- **heavy** (deep multi-area investigation or consequential decision): `units = 1.5`, `storyPoints = 0.5`.

Add one `breakdown` line naming the tier and reason, for example `"analysis — medium: compared two options and recommended one = 0.75 units"`. Set `storyPointDays` equal to `storyPoints`. Analysis attached to a development task is an activity and needs no separate scoring.

## Summary rules

- Keep the SAME `taskId`/`id` for the task's whole life. One file per task per UTC day. Never merge unrelated tasks. Never split one deliverable across files.
- Every `work.*Count` equals its paired array length. Every human-readable field is plain business language with exact resource names.
- Always include `"toolName": "Kiro"`, `actualTime.sessions[]`, and `turnaroundTime`.
