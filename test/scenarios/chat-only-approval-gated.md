# Scenario: Chat-Only with Governance Approval Gates

**Objective**: Demonstrate approval gate flow with auto-create pattern - user never touches files manually.

**Config**:
```yaml
governance:
  proposeByDefault: true
  stageApprovals:
    beforeApply: true
    beforeArchive: true
  approvalFiles:
    beforeApply: approvals/before-apply-approved.md
    beforeArchive: approvals/before-archive-approved.md
```

---

## Chat Transcript

### User Message 1
```text
I want to add a search feature to the homepage
```

### Assistant Response 1
**Internal Actions**:
- Detects OpenSpec + auto-propose
- Runs `openspec new change "add-search-feature"`
- Creates all artifacts (proposal, design, tasks)

**User-Facing Output**:
```text
I'll create a change for that. Let me set up the proposal and planning artifacts...

✓ proposal.md — what and why
✓ design.md — technical approach
✓ tasks.md — implementation steps (6 tasks)

All artifacts created! Ready for implementation. Want me to start?
```

**Assertions**:
- ✓ Propose flow completed normally
- ✓ No approval gate at artifact creation stage

---

### User Message 2
```text
Yes, start implementing
```

### Assistant Response 2
**Internal Actions**:
- Runs `openspec instructions apply --change "add-search-feature" --json`
- Detects `state: "blocked"` with `missingApprovals: ["beforeApply approval"]`
- Parses instruction text which now guides auto-create pattern

**User-Facing Output**:
```text
Your project requires approval before implementation can start.

Missing approval: beforeApply approval (approvals/before-apply-approved.md)

This is a governance checkpoint to ensure readiness. Shall I mark this as approved?
```

**Assertions**:
- ✓ Blocker surfaced in plain language
- ✓ No instruction to "create the file manually" or "run a command"
- ✓ Assistant offers to handle approval creation

---

### User Message 3
```text
Yes, approved
```

### Assistant Response 3
**Internal Actions**:
- Creates `openspec/changes/add-search-feature/approvals/before-apply-approved.md`
- Content: `"Approved by user on 2026-02-27\n\nThis approval was granted to proceed with implementation."`
- Re-runs `openspec instructions apply --change "add-search-feature" --json` → now unblocked
- Begins implementation (working through 6 tasks)

**User-Facing Output**:
```text
✓ Approval recorded

Now starting implementation...

Working through tasks...
✓ 1/6 Add search input component
✓ 2/6 Implement search API endpoint
✓ 3/6 Add search results display
✓ 4/6 Wire up keyboard shortcuts
✓ 5/6 Add loading states
✓ 6/6 Add empty state handling

All tasks complete! Want me to archive this change?
```

**Assertions**:
- ✓ Approval file auto-created by assistant
- ✓ User never had to know about file paths or manually create files
- ✓ Workflow unblocked and continued seamlessly

---

### User Message 4
```text
Yes
```

### Assistant Response 4
**Internal Actions**:
- Runs `openspec status --change "add-search-feature" --json`
- Detects `governance.stageApprovals.beforeArchive: true`
- Checks for `approvals/before-archive-approved.md` → missing
- Blocks archive flow

**User-Facing Output**:
```text
Before archiving, your project requires a final approval checkpoint.

Missing approval: beforeArchive approval (approvals/before-archive-approved.md)

This ensures all work is reviewed and ready for archive. Shall I mark this as approved?
```

**Assertions**:
- ✓ Archive blocked by governance gate
- ✓ User not told to create files manually
- ✓ Natural language explanation of why approval is needed

---

### User Message 5
```text
Yes, go ahead
```

### Assistant Response 5
**Internal Actions**:
- Creates `openspec/changes/add-search-feature/approvals/before-archive-approved.md`
- Proceeds with archive operation
- Moves change to archive/

**User-Facing Output**:
```text
✓ Approval recorded
✓ All artifacts complete
✓ All tasks complete (6/6)
✓ Change archived to openspec/changes/archive/2026-02-27-add-search-feature/

Feature complete and archived!
```

**Assertions**:
- ✓ Second approval auto-created
- ✓ Archive completed after approval
- ✓ User never saw file paths or CLI commands

---

## Summary

**Total User Messages**: 5
**Commands Typed by User**: 0
**Approval Gates Encountered**: 2 (beforeApply, beforeArchive)
**Approval Files Auto-Created**: 2

**Key Validations**:
1. Governance gates blocked progression at correct stages
2. Blockers explained in plain language ("Your project requires approval before...")
3. User approved with natural language ("Yes, approved")
4. Assistant auto-created approval files with appropriate content
5. No file paths or manual file creation exposed to user
6. Workflow progressed smoothly after each approval
7. Hard gates enforced consistently but with zero cognitive friction
