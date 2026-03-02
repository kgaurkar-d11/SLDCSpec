# Scenario: Chat-Only with Multiple Active Changes

**Objective**: Demonstrate disambiguation prompt when multiple changes exist, all through natural conversation.

**Config**: 
- `governance.resumeInNewChat: auto-if-single` (but won't trigger with 3 changes)
- Three active changes exist with varying progress

**Setup**:
- Change `add-dark-mode` (2/4 tasks complete)
- Change `fix-login-bug` (all artifacts done, 0/3 tasks complete - ready to implement)
- Change `refactor-api` (only proposal.md exists, no other artifacts yet)

---

## Chat Transcript

### User Message 1
```text
What should I work on?
```

### Assistant Response 1
**Internal Actions**:
- Detects OpenSpec is initialized
- Runs `openspec list --json` → finds 3 active changes
- Since count > 1, enters disambiguation flow
- For each change, runs `openspec status --change "<name>" --json` to get progress details

**User-Facing Output**:
```text
You have 3 active changes:

1. **add-dark-mode** (2/4 tasks complete)
   In progress - working on implementation

2. **fix-login-bug** (ready to implement)
   All planning done - 3 tasks waiting

3. **refactor-api** (proposal only)
   Early stage - needs design and tasks

Which would you like to continue?
```

**Assertions**:
- ✓ All changes listed with meaningful status descriptions
- ✓ No command syntax shown (`/opsx:apply add-dark-mode`, etc.)
- ✓ Natural language options
- ✓ User prompted to choose with plain English

---

### User Message 2
```text
Let's finish the dark mode one
```

### Assistant Response 2
**Internal Actions**:
- Interprets user response (matched "dark mode" → "add-dark-mode")
- Runs `openspec instructions apply --change "add-dark-mode" --json`
- Sees 2/4 tasks done, continues from task 3

**User-Facing Output**:
```text
Resuming add-dark-mode (2/4 tasks complete)...

Working on task 3/4: Create theme toggle component
[...implements task...]
✓ Task 3 complete

Working on task 4/4: Add localStorage persistence
[...implements task...]
✓ Task 4 complete

All tasks complete! Want me to archive this change?
```

**Assertions**:
- ✓ User's natural language choice ("the dark mode one") correctly interpreted
- ✓ No explicit change name required
- ✓ Picked up at correct task (3/4)

---

### User Message 3
```text
Yes, and then let's tackle that login bug
```

### Assistant Response 3
**Internal Actions**:
- Archives `add-dark-mode`
- Automatically switches context to `fix-login-bug`
- Runs `openspec instructions apply --change "fix-login-bug" --json`
- Sees 0/3 tasks, starts from task 1

**User-Facing Output**:
```text
✓ add-dark-mode archived to archive/2026-02-27-add-dark-mode/

Switching to fix-login-bug...

Working through tasks...
✓ 1/3 Add redirect parameter validation
✓ 2/3 Update login handler logic
✓ 3/3 Add unit tests for redirect cases

All tasks complete! Want me to archive this change?
```

**Assertions**:
- ✓ Context switch handled seamlessly
- ✓ User directed flow with natural language
- ✓ No need to type change names explicitly or run commands

---

### User Message 4
```text
Archive it. What's left?
```

### Assistant Response 4
**Internal Actions**:
- Archives `fix-login-bug`
- Runs `openspec list --json` → finds 1 remaining change: `refactor-api`
- Since only 1 change left, automatically references it

**User-Facing Output**:
```text
✓ fix-login-bug archived to archive/2026-02-27-fix-login-bug/

You have one remaining change: **refactor-api** (proposal only)

This change needs design and task artifacts before implementation. Want me to create them?
```

**Assertions**:
- ✓ Active change tracking across multiple context switches
- ✓ Assistant proactively reports remaining work
- ✓ Offers next logical action

---

### User Message 5
```text
Not now, let's do that later
```

### Assistant Response 5
**User-Facing Output**:
```text
No problem! The refactor-api change will be waiting when you're ready.

All caught up with active implementation work.
```

**Assertions**:
- ✓ User can defer work naturally
- ✓ No forced workflow progression

---

## Summary

**Total User Messages**: 5
**Commands Typed by User**: 0
**Changes Worked On**: 3 (disambiguated, then sequentially addressed)
**Context Switches**: 2

**Key Validations**:
1. With 3 active changes, assistant listed all with status (no auto-select)
2. User chose change with natural language ("the dark mode one")
3. Assistant interpreted fuzzy matches correctly
4. Mid-session context switch handled ("then let's tackle that login bug")
5. After completing 2 changes, assistant proactively surfaced the remaining one
6. No numbered options required (e.g., "select option 1") - conversational selection worked
7. Zero command syntax anywhere in the conversation
8. Disambiguation prompt was clear and actionable
