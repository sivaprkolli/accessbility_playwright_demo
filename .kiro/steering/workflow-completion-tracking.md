---
inclusion: always
---

# Workflow Task Lifecycle and Completion Tracking

Every workflow or spec task that produces real work MUST write or update a machine-readable task record on disk. The ProdMetrics Agent Tracker extension only forwards what exists on disk; it cannot infer or merge task lifecycles. The final step of a run writes `completion.json` as its LAST work action. A tracked spec task must write one too, because the extension does not observe Kiro's `PostTaskExec` event.

This guide mirrors the conversation-summary steering (same task identity, deduplication, counting, scoring, and wording rules). The only differences are the folder, file names, and a few schema fields noted below.

## Routing (read first: never mix workflows and conversations)

- EVERY file a workflow run produces (planner output, implement/review steps, verification notes, the final completion) goes inside `.agents/tasks/workflows/<yyyy-mm-dd>/<workflow-id>/<file>`, regardless of the file's `type` field.
- A workflow step agent must NEVER write into `.agents/tasks/conversations/**` and must NEVER create an old-style flat `.agents/tasks/<slug>/completion.json`.
- Use a distinct name per step (`plan.md`, `step-implement.json`, `review.json`, `verification.md`, `completion.json`) so files never collide.
- `conversations/<yyyy-mm-dd>/<id>.json` is only for plain conversation turns. The folder is chosen by who writes it (workflow step or conversation turn), not by the file's `type`.

## Layout

- `<yyyy-mm-dd>` is the workflow's UTC start date, fixed for the life of the run. A run continuing across days keeps its start-date folder, and a past run's folder is never mutated.
- `<workflow-id>` is the run id, for example `wf_916592ec3fc5bcd9`. It identifies the run, not the task.
- All files in one folder form ONE workflow record, merged as files are added or updated. The extension sends each file separately, tagged with the day and workflow id, so the backend patches the same record.
- `completion.json` matches the FEAT-xxx.json schema in `.agents/tasks/task-manager-dashboard/features/`.
- Work spanning both repos gets one record per repo, under that repo's `.agents/tasks/workflows/`.

## Task identity (task first, run second)

The deliverable is the primary identity. Workflow runs, conversations, and sessions are only sources of activity.

- `taskId`: stable identity of one actual development or business task. It is the deduplication and aggregation key. `id` holds the same value.
- `workflowIds`: unique list of every workflow run that contributed. Append each once.
- `conversationIds`: unique list of every conversation that contributed.
- `sessionId`: one working session. It never creates a new task by itself.
- `deliverableId`: stable identity of each distinct screen, API integration, endpoint, module, component, test suite, or verified defect.

NEVER use a workflow ID, conversation ID, session ID, filename, date, prompt, or AI tool name as the task identity. A new workflow run is not automatically a new task.

### What belongs in one task

All work toward the same deliverable stays in ONE task: requirements, investigation, planning, analysis, UI, API design and integration, endpoints, tests, PR preparation, review feedback, follow-up fixes, merge-conflict resolution, re-testing, and continuation in another run, conversation, session, or tool.

Create a NEW task only for a genuinely separate deliverable. Similar descriptions alone do not justify merging. If the relationship is uncertain, do not silently merge: ask for task context or record the activity as an unresolved task association.

### Task discovery (strongest evidence first)

1. Explicit task ID from the user, ticket, tracker, or existing context.
2. `taskId` already carried in the workflow, spec, or conversation context.
3. Matching project + Jira/ticket ID, PR/branch reference, or other stable work-item ID.
4. Matching `deliverableId` / `resourceKey` and project.
5. Semantic match on title, goal, affected resources, and prior activity. This is a candidate only, never proof.

If a reliable match exists, reuse its `taskId`, append the new activity, update the record, and preserve history. Otherwise create a new stable `taskId`. Prefer explicit identity over inference.

## Records across runs and days

- A new workflow run for an existing task gets its own `<workflow-id>` folder, but its `completion.json` reuses the SAME `taskId`/`id` and lists the run in `workflowIds`. The backend aggregates by `taskId`, not by run.
- Within one run, update `completion.json` in place. Do not create another completion file per step, phase, prompt, or session.
- A task continuing on a later UTC day through a new run creates a new run folder under that day with the same `taskId`, referencing prior records where available. Never mutate a closed day's folder.
- Backend deduplication by `taskId` needs matching extension/backend support. Until it is deployed, instructions alone cannot enforce it.

## Analysis vs. development

- Analysis or planning for an identifiable task is an activity in that task's record, not a separate record.
- Standalone analysis (not tied to a deliverable) gets one record with `type: "analysis"`, all `work.*` at `0`/`[]`, and weightage from the analysis tiers below.
- A task that starts as analysis and becomes implementation keeps the SAME ID and keeps its analysis history. Use `type` `feature | refactor | fix | chore` for development.

## Activities

Append an `activities` entry per meaningful phase or continuation: `activityId` (stable, unique within the task, idempotent on retry), `phase`, `workflowId`, `conversationId` and `sessionId` when known, `toolName` when known, UTC `startedAt`/`endedAt` when grounded, and a plain-language `summary`. Phases: `analysis`, `design`, `development`, `integration`, `testing`, `pr_review`, `review_changes`, `bug_fix`, `conflict_resolution`, `verification`.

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

- Login Screen built, then revised for validation, styling, review feedback: one created screen.
- Authentication API integrated, then headers/retry changed: one integrated API. Use `apisIntegrationsUpdated` only for integrations that existed before this task.
- Endpoint created, then validation revised: one created endpoint.
- Shared component created, then refined: one created component.
- Tests added over several iterations: count unique tests, not reruns.

### Idempotency and count rules

- Resent files or events must not change counts. Upsert on `taskId` + `activityId` for activities and `taskId` + `deliverableId` for deliverables. Merge activities first, then deliverables, then recompute counts and weightage from the deduplicated registry.
- Created arrays list each unique resource once. Updated arrays are for resources that existed BEFORE this task and are listed at most once. A resource created in this task stays "created" when refined later.
- Score each `deliverableId` once. Never score the same resource as both created and updated. Extra effort goes in activity history and session time.
- Every `*Count` equals its paired array length, which is the number of unique deliverables, not edits, prompts, commits, or activities.
- `bugFixes` lists unique verified defects only.
- Analysis, PR review, conflict resolution, test reruns, and repeated prompts are not deliverables unless they produce a distinct countable outcome.

## `completion.json` schema

Fill the fields that apply and set the rest to `0`/`[]`. Never omit a field. Set `id` equal to `taskId`. `toolName` is always the literal `"Kiro"`, right after `id`, never inferred. The extension adds its own detected tool name separately.

```json
{
  "id": "<stable-task-id>",
  "taskId": "<stable-task-id>",
  "toolName": "Kiro",
  "workflowIds": ["<workflow-id>"],
  "conversationIds": ["<conversation-id-when-known>"],
  "projectId": "<project-id-when-known>",
  "externalTaskId": "<jira-or-task-tracker-id-when-known>",
  "activities": [
    {
      "activityId": "<stable-activity-id>",
      "phase": "analysis|design|development|integration|testing|pr_review|review_changes|bug_fix|conflict_resolution|verification",
      "workflowId": "<workflow-id>",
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
  "type": "feature | refactor | fix | chore | analysis",
  "name": "[FE/BE][UI/API/ENDPOINT] Clear and neat task name",
  "description": "One-paragraph summary of WHAT the task set out to do.",
  "status": "completed",
  "detailsMarkdown": "## Overview\nParagraph explaining in detail WHAT was done in this task...\n\n## What changed\n- **Backend:** bullet\n- **Frontend:** bullet\n\n## Notes\ncaveats/follow-ups.",
  "work": {
    "screens": ["Name of each screen/page/view created (UI projects)"],
    "screensCount": 0,
    "screensUpdated": ["Name of each existing screen/page/view modified"],
    "screensUpdatedCount": 0,
    "apisDesigned": ["Name/route of each API contract designed (even if mock/not wired)"],
    "apisDesignedCount": 0,
    "apisIntegrated": ["Name/route of each API wired to the UI/service layer"],
    "apisIntegratedCount": 0,
    "apisIntegrationsUpdated": ["Name/route of each existing API integration changed"],
    "apisIntegrationsUpdatedCount": 0,
    "endpointsCreated": ["Route/handler of each server endpoint implemented"],
    "endpointsCreatedCount": 0,
    "endpointsUpdated": ["Route/handler of each existing server endpoint modified"],
    "endpointsUpdatedCount": 0,
    "modulesCreated": ["Name of each module/service/package created"],
    "modulesCreatedCount": 0,
    "modulesUpdated": ["Name of each existing module/service/package modified"],
    "modulesUpdatedCount": 0,
    "sharedComponentsCreated": ["Name of each NEW shared/global component created"],
    "sharedComponentsCreatedCount": 0,
    "sharedComponentsUpdated": ["Name of each existing shared/global component modified"],
    "sharedComponentsUpdatedCount": 0,
    "testsAdded": ["Name/area of each test added or updated"],
    "testsAddedCount": 0,
    "bugFixes": ["<Bug/symptom> — <root cause and the fix applied>"],
    "bugFixesCount": 0,
    "unitTests": ["<Test name/area> — <what behaviour it verifies>"],
    "unitTestsCount": 0,
    "unitTestsUpdated": ["<Test name/area> — <what changed in an existing unit test>"],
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
      { "session": "<run/session id or date>", "startedAt": "2026-01-01T00:00:00Z", "endedAt": "2026-01-01T00:20:00Z" }
    ]
  },
  "iterations": 1,
  "iterationsSummary": [
    { "iteration": 1, "at": "2026-01-01T00:00:00Z", "summary": "What this first pass did, in one or two plain sentences." }
  ],
  "verdict": "APPROVED"
}
```

- `detailsMarkdown` is one Markdown string (no raw HTML) with `## ` sections (Overview, What changed, Bug fixes, Testing), paragraphs, `- ` bullets, `**bold**`, and `\n` line breaks.
- The `work` object gives the backend counts without parsing `plan.md`. The final step fills it from the actual plan and implementation.

### Iterations

`completion.json` is updated in place as the run progresses or the same task is worked on again.

- `iterations` is `1` on the first write and goes up by exactly 1 on every later rewrite. Never reset or skip. A genuinely new task starts at `1`. A continuation record for the same task continues the task-level sequence.
- `iterationsSummary` is APPEND-ONLY, with one `{iteration, at, summary}` entry per pass, so its length always equals `iterations`. `at` is the UTC ISO-8601 write time. `summary` is one or two plain sentences on ONLY what that pass added or changed. Never rewrite or delete earlier entries.

### Time

- `actualTime.sessions[]` is the real time to complete (PRIMARY). One entry per working session with real `startedAt`/`endedAt`; the backend sums the spans. On a resume, APPEND a new session. Never rewrite an earlier span or stretch one across an idle gap. Only author spans grounded in real timestamps. Required whenever real work happened.
- `turnaroundTime` is the calendar span only (SECONDARY). `startedAt` is stamped on the FIRST completion write and never changes. `endedAt` is now on every write. If `startedAt` can't be determined, omit it and the backend falls back to the record's `created_at`/`updated_at` (`source: "derived"`). The backend derives `seconds`, `humanized`, and `source` for both.

### Weightage

`weightage` is a top-level sibling of `work`. `units` is total workload (weighted sum of deliverables x complexity, independent of time). `storyPoints` is estimated days (1 SP = 1 day, fractions allowed), and `storyPointDays` equals it. The two are independent.

| key | base weight |
| --- | --- |
| `screens` / `screensDeveloped` | 0.75 |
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

`units = Σ (count × base × complexity)`. Add one auditable `breakdown` line per key, for example `"screens — 1 x base 0.75 x high 1.75 = 1.31 units"`. Recompute from unique deliverables after deduplication. Never add weightage again when the same task is rewritten or an event is retried. For a no-work record, set `units`, `storyPoints`, and `storyPointDays` to `0` and `breakdown` to `[]`.

#### Standalone analysis tiers

Score by investigation effort, with `work.*` at `0`/`[]`:

- **light** (quick lookup, one answer): `units = 0.25`, `storyPoints = 0.1`.
- **medium** (several questions, options compared, short diagnosis): `units = 0.75`, `storyPoints = 0.25`.
- **heavy** (deep multi-area investigation or consequential decision): `units = 1.5`, `storyPoints = 0.5`.

Add one `breakdown` line naming the tier and reason, for example `"analysis — medium: compared two options and recommended one = 0.75 units"`. Set `storyPointDays` equal to `storyPoints`. Analysis attached to a development task is an activity and needs no separate scoring.

## Title format: `[LAYER][TYPE] Clear task name`

- **Layer**: `FE` (frontend only), `BE` (backend only), or `FE/BE` (both, always `FE` first).
- **Type**: every kind of deliverable present, joined with `/` in the order `UI`, `API`, `ENDPOINT`.
  - `UI`: screens, components, visual changes (`screens*`, `uiUpdates`, `sharedComponents*`, `componentsCreated`).
  - `API`: APIs wired or changed (`apisIntegrated`, `apisIntegrationsUpdated`, `apisDesigned`).
  - `ENDPOINT`: server endpoints created or changed (`endpointsCreated`, `endpointsUpdated`).
  - Work fitting none (module, config, refactor, merge conflict, steering change) uses `[CHORE]`. Standalone analysis uses `[ANALYSIS]`.
- **Task name**: 4-10 words, Title Case, plain language, describing the outcome rather than the steps. No file names, code symbols, ticket numbers, or trailing period.

Examples:

- `[FE/BE][UI/API/ENDPOINT] Employee and Project Pages Attendance Graphs with Late and Break`
- `[FE][UI] Average Working Hours Single Stacked Bar`
- `[BE][ENDPOINT] Attendance Graphs Late Percentage and Break Hours`
- `[FE][CHORE] Resolve Frontend Route Merge Conflict`
- `[FE/BE][ANALYSIS] Why Break Hours Showed Zero`

Re-title on EVERY iteration: recompute both tags from the record's full accumulated `work` (tags only grow, never drop), rewrite the name to summarize the whole task instead of appending "and ..." clauses, and keep `id` unchanged.

## Human-readable language

`name`, `description`, `detailsMarkdown`, and every `work.*` item must be plain business language a non-developer manager understands. No code identifiers, file paths, function or variable names, commit-speak, or framework jargon.

Each `work` item uses `"<Exact name> — <plain description>"` and names the exact user-facing resource. Spell "endpoint" as one word and give its route.

- Bad: `"screens": ["Login"]` or `"TeamActivityEmployeePage.jsx rewrite"`
- Good: `"screens": ["Employee Details page — profile header, four KPI cards, a trend chart, and a paginated activity table with status badges"]`
- Good: `"endpointsCreated": ["Employee KPI endpoint (/employee/{id}/kpi) — returns an employee's totals for the selected period"]`

## What the extension sends

The extension forwards EVERY `.json`/`.md` under `.agents/**` regardless of status. There is no completion gate, and the backend classifies lifecycle (in_progress, completed, approved, aborted) from the fields. A stopped or review-skipped workflow still reports whatever reached disk. Each payload includes:

- `day` + `workflowId`: grouping keys from the path, so every file patches the same workflow record.
- `fileId`: repo-relative path, the per-file upsert key (latest only, no history).
- `contentHash`: sha256. A file is re-sent only when its content changes, so an identical rewrite is skipped. Moving `review.json` from `in_progress` to `approved` triggers a new send. Hashes live in the extension's global state, not in per-repo files.
- `status` / `verdict`: lifted to the top when present.
- `summary`: built from `id`, `type`, `name`, `description`, `detailsMarkdown`, `status`, `verdict`. The `work` object flows through `contentJson`.
- `contentJson` (parsed JSON) and `content` (raw text).
