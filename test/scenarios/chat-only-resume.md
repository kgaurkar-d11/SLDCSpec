# Scenario: Chat-Only Resume Active Change

**Objective**: Demonstrate auto-resume behavior in a new chat with one active change.

**Config**: 
- `governance.resumeInNewChat: auto-if-single`
- One active change exists with partial progress (2/5 tasks complete)

**Setup**:
- Change `add-dark-mode` exists at `openspec/changes/add-dark-mode/`
- Artifacts: proposal.md, design.md, tasks.md all complete
- Tasks: 2 of 5 marked as `[x]` (done), 3 marked as `[ ]` (pending)

---

## Chat Transcript

### User Message 1
```text
Let's keep working
```

### Assistant Response 1
**Internal Actions** (on new chat start):
- Detects OpenSpec is initialized
- Runs `openspec list --json` → finds 1 active change: "add-dark-mode"
- Reads `governance.resumeInNewChat: auto-if-single`
- Auto-selects the single change (no prompt needed)
- Runs `openspec instructions apply --change "add-dark-mode" --json`
- Parses progress: 2/5 tasks complete
- Reads context files and resumes from task 3

**User-Facing Output**:
```text
I see you have an active change: add-dark-mode (2/5 tasks complete).
Picking up where we left off...

Working on task 3/5: Add CSS variables for theme colors
[...implements the task...]
✓ Task 3 complete

Working on task 4/5: Create theme toggle component
[...implements the task...]
✓ Task 4 complete

Working on task 5/5: Add localStorage persistence
[...implements the task...]
✓ Task 5 complete

All tasks complete! Want me to archive this change?
```

**Assertions**:
- ✓ Assistant detected active change automatically
- ✓ No command syntax shown ("openspec list", "openspec apply", etc.)
- ✓ User didn't have to specify change name or run any command
- ✓ Progress announced naturally ("2/5 tasks complete")
- ✓ Auto-resume happened seamlessly

---

### User Message 2
```text
Yes, archive it
```

### Assistant Response 2
**Internal Actions**:
- Runs archive flow
- Moves change to archive/

**User-Facing Output**:
```text
✓ All artifacts complete
✓ All tasks complete (5/5)
✓ Change archived to openspec/changes/archive/2026-02-27-add-dark-mode/

Change finalized!
```

**Assertions**:
- ✓ Archive completed without explicit `/opsx:archive` command from user
- ✓ Natural language confirmation only

---

## Summary

**Total User Messages**: 2
**Commands Typed by User**: 0
**Auto-Resume Triggered**: Yes (single active change detected)

**Key Validations**:
1. On new chat start, `openspec list --json` was run internally to detect active changes
2. With exactly one active change and `resumeInNewChat: auto-if-single`, assistant auto-resumed
3. User was informed of which change was selected ("add-dark-mode")
4. Progress state was preserved across chat sessions
5. No command syntax exposed to user at any point
