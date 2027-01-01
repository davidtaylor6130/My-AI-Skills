<!-- Generated from skills/Github/github-create-pr/SKILL.md; edit that file instead. -->

# GitHub Create PR

Read [the shared guidance entry guide](../using-references.md), then follow its shared context and
action policy. Read [the PR format](../pr-format.md) before drafting. Linked workflows are
bundled with this skill.

## Establish the candidate

Confirm the task workspace, intended base/head and the actual diff/commits proposed for that base.
Apply [the GitHub repository/root prerequisite](../repository-context.md#github-publication-prerequisite): a missing repository or intended
root/base leaves a local draft awaiting a human re-trigger, without automatic availability checks.
Keep uncommitted work distinct from the revision a pushed PR would contain. For isolated batches,
follow [the worktree guide](../worktrees.md): one PR per task worktree by default, with dependencies
recorded. Opening PRs does not require combining worktrees first.

Inspect the relevant implementation and existing check/review evidence. Give actionable feedback
on defects or missing checks before calling the candidate ready. Follow [the review workflow](../review-workflow.md)
for reviewer selection, iterations and required-review completion before publication. If a commit is needed, use
[the shared commit workflow](../commits.md); PR preparation does not require an automatic commit.

## Prepare the PR

Use the PR format's title, short explanation, conditional visuals, Proof, Review and factual
model/app/harness attribution. Refresh the whole description when scope changes. Describe the final
candidate for a reviewer who has not read this conversation.

Read any issue before claiming its resolution. Use `Closes #<number>` only for a resolved issue;
use `Related to #<number>` for partial work or remaining acceptance. A commit's issue reference
is not proof of a fix, and a PR need not have an issue.

Search for an existing PR for the same head/base and inspect its scope. Prepare an edit when the
PR already exists. When the host provides PR-linking tools, register an existing PR as soon as work
on it starts, or a new PR immediately after creation; report linking failures honestly.

## Publication handoff

Use [the shared publishing workflow](../publishing.md) and action policy for the exact title/body,
base/head, draft/ready status, pushes, attachment selection, approval, submission and verification.

Required review and validation must complete before any PR is created, including a draft. Keep a
local draft while a required reviewer is pending; follow the review workflow's wait/resume handling
for usage limits. After those gates pass, use the draft/ready state David approved.
Return the verified URL and current readiness. Follow host linking requirements, including a final
linked-PR check where available. Opening a PR does not approve its merge or product acceptance.
