# Scenario: Chat-Only New Feature

**Objective**: Demonstrate a complete feature lifecycle using only natural language, no user-issued commands.

**Config**: Default governance settings (proposeByDefault: true, no approval gates enabled)

---

## Chat Transcript

### User Message 1
```text
I want to add a logout button to the header
```

### Assistant Response 1
**Internal Actions** (invisible to user):
- Detects OpenSpec is initialized
- Runs `openspec list --json` → 0 active changes
- Reads `governance.proposeByDefault: true` from config
- Auto-enters propose flow
- Runs `openspec new change "add-logout-button"`
- Runs `openspec status --change "add-logout-button" --json` to get artifact order
- Creates artifacts in dependency order:
  - Gets `openspec instructions proposal --change "add-logout-button" --json`
  - Writes `proposal.md`
  - Gets `openspec instructions design --change "add-logout-button" --json`
  - Writes `design.md`
  - Gets `openspec instructions tasks --change "add-logout-button" --json`
  - Writes `tasks.md`

**User-Facing Output**:
```text
I'll create a change for that. Let me set up the proposal and planning artifacts...

✓ proposal.md — what and why
✓ design.md — technical approach  
✓ tasks.md — implementation steps (4 tasks)

All artifacts created! Ready for implementation. Want me to start?
```

**Assertions**:
- ✓ No command syntax shown to user
- ✓ User never typed `/opsx:propose` or any other command
- ✓ All CLI commands executed internally
- ✓ Output uses natural language prompts

---

### User Message 2
```text
Yes, go ahead
```

### Assistant Response 2
**Internal Actions**:
- Runs `openspec instructions apply --change "add-logout-button" --json`
- Parses task list and progress (0/4 complete)
- Reads context files (proposal.md, design.md, tasks.md)
- Implements each task:
  - Task 1: Add logout button component to header
  - Task 2: Wire up click handler
  - Task 3: Implement session clearing function
  - Task 4: Add confirmation dialog
- Updates tasks.md marking each `- [ ]` → `- [x]`

**User-Facing Output**:
```text
Working through tasks...
✓ 1/4 Add logout button component to header
✓ 2/4 Wire up click handler
✓ 3/4 Implement session clearing function
✓ 4/4 Add confirmation dialog

All tasks complete! Want me to archive this change?
```

**Assertions**:
- ✓ No mention of "Run /opsx:apply" or similar
- ✓ Natural language progress updates
- ✓ Prompts user with "Want me to archive" not "Run /opsx:archive"

---

### User Message 3
```text
Yes
```

### Assistant Response 3
**Internal Actions**:
- Runs `openspec status --change "add-logout-button" --json`
- Checks artifact completion (all done)
- Checks task completion (4/4 done)
- Checks for delta specs (none exist in this case)
- Runs archive operation (moves change to archive/)

**User-Facing Output**:
```text
✓ All artifacts complete
✓ All tasks complete (4/4)
✓ Change archived to openspec/changes/archive/2026-02-27-add-logout-button/

Feature complete!
```

**Assertions**:
- ✓ User never typed any command
- ✓ Complete lifecycle executed through natural conversation
- ✓ Archive completed without command syntax

---

## Summary

**Total User Messages**: 3
**Commands Typed by User**: 0
**Commands Executed Internally**: ~10+ (all transparent)

**Key Validations**:
1. No `/opsx:*` or `openspec ...` syntax appeared in any user-facing output
2. All workflow progression happened through natural language prompts
3. Internal CLI orchestration remained reliable and invisible
4. User experience was conversational, not command-driven
