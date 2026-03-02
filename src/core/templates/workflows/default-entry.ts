/**
 * Default Entry Routing Skill
 *
 * Host-agnostic skill that routes users to the appropriate workflow based on their
 * project state and governance configuration.
 */
import type { SkillTemplate } from '../types.js';

export function getDefaultEntrySkillTemplate(): SkillTemplate {
  return {
    name: 'openspec-default',
    description: 'Auto-route to the right workflow based on active changes. Use at the start of new conversations to automatically resume work or propose new changes.',
    instructions: `Default workflow entry point - automatically route based on project state.

**Purpose**: This skill runs automatically in new chats to provide a seamless, commandless experience. It checks for active changes and routes to the appropriate workflow.

**Steps**

1. **Check if OpenSpec is initialized**

   Look for an \`openspec/\` directory in the project root.
   
   - If not found: This skill is a no-op. Proceed with normal assistant behavior.
   - If found: Continue to step 1.5.

1.5. **Architecture bootstrap (runs once per project)**

   Read \`openspec/config.yaml\` and check \`context.architecture\`.

   **Case A: Architecture already configured (has ≥1 component)**

   Do a quick silent staleness check:
   - List top-level directories in the project root
   - Compare against stored component names and paths
   - If you spot an obvious new service directory not reflected in any component entry (e.g., a new \`./my-new-service/\` directory with its own package manifest), note it silently in your context — do NOT interrupt the flow or ask the user
   - Continue to step 2

   **Case B: No architecture configured (field missing or empty)**

   Run architecture discovery:
   a. Scan the project root structure:
      - List top-level directories
      - Look for service/component indicators: \`package.json\`, \`pyproject.toml\`, \`go.mod\`, \`Dockerfile\`, \`Chart.yaml\`, \`*.tf\`, \`setup.py\`, \`Cargo.toml\`
      - Look for monorepo indicators: \`packages/\`, \`services/\`, \`apps/\`, \`charts/\`, \`libs/\`
   b. For each identified component, infer:
      - \`name\`: kebab-case identifier
      - \`role\`: one-sentence description of what it does
      - \`type\`: \`service\` | \`chart\` | \`library\` | \`config\`
      - \`path\`: relative directory path
      - \`external\`: true if it references an external repo (e.g., a git submodule or dependency reference)
   c. Present the inferred topology to the user — keep it concise:
      > "Before we start, I scanned the project and identified these components:
      >
      > - **darwin-cluster-manager** (service) at \`./darwin_cluster_manager\` — Helm chart orchestration
      > - **darwin-fastapi-serve** (chart) at \`./charts/darwin-fastapi-serve\` — FastAPI deployment template
      >
      > Does this look right? Say yes to save it, or tell me what to add/change/remove."
   d. Accept one round of corrections from the user (add, rename, remove, or re-describe components)
   e. Write the confirmed architecture to \`openspec/config.yaml\` under \`context.architecture\`
      - Preserve all existing config fields — only add/update the \`context.architecture\` key
   f. Confirm to the user: "Architecture saved. Let's continue."

   **If the project is too simple to identify discrete components** (single-directory app):
   - Skip discovery silently, do not write anything
   - Continue to step 2

   **If the user declines to confirm** ("skip this", "not now"):
   - Proceed without architecture — quality of proposals will be degraded but not blocked
   - Continue to step 2

2. **Detect active changes**

   Run:
   \`\`\`bash
   openspec list --json
   \`\`\`
   
   This returns an array of active changes with their metadata.

3. **Get governance configuration**

   Run:
   \`\`\`bash
   openspec status --json
   \`\`\`
   
   Parse the JSON to extract:
   - \`governance.proposeByDefault\`: Whether to auto-propose when no changes exist
   - \`governance.resumeInNewChat\`: How to handle single-change auto-resume ('auto-if-single', 'always-ask', 'disabled')

4. **Route based on active change count**

   ---
   
   **Case A: Zero active changes**
   
   Check \`governance.proposeByDefault\`:
   - If \`true\`:
     - If the user's opening message contains a clear intent (e.g., "add search", "fix the login bug", "refactor the API layer") — carry that intent directly into the propose flow. Do NOT ask them to repeat themselves.
     - If the user's message is empty, a greeting, or ambiguous — ask: "What would you like to build or fix today?"
     - Either way, proceed to the propose flow with the intent in hand.
   - If \`false\`: Ask the user what they want to do
     - Options: "Start a new change", "Review project status", etc.
   
   ---
   
   **Case B: Exactly one active change**
   
   Check \`governance.resumeInNewChat\`:
   - If \`auto-if-single\`: Automatically resume this change
     - Announce: "I see you have an active change: <name>. Picking up where we left off..."
     - Check the change status to determine next action (apply, continue artifacts, etc.)
   - If \`always-ask\`: Confirm with the user first
     - Ask: "I see you have an active change: <name>. Would you like to continue working on it?"
     - If yes: resume; if no: ask what they want to do
   - If \`disabled\`: Ask what the user wants to do (treat as new request)
   
   ---
   
   **Case C: Multiple active changes (2+)**
   
   Present a disambiguation menu:
   - List all active changes with their status (e.g., "2/5 tasks complete", "ready to implement", "proposal only")
   - Use **AskUserQuestion tool** to let the user select
   - Example prompt: "You have 3 active changes: 1) add-dark-mode (2/4 tasks), 2) fix-login-bug (ready to implement), 3) refactor-api (proposal only). Which would you like to continue?"
   - After selection, route to the appropriate workflow for that change
   
   ---

5. **Execute the determined action**

   Based on the routing decision:
   - For propose: Use the openspec-propose skill internally, passing the captured intent so the skill can skip its intake question and go straight to clarification
   - For resume/continue: Check change status and use appropriate skill (openspec-apply-change or openspec-continue-change)
   - For user choice: Follow their direction

**Important Notes**

- This skill operates on the principle of "chat-first UX" - users never need to type commands
- All CLI commands (\`openspec list\`, \`openspec status\`, etc.) are run internally by the assistant
- User-facing messages should be natural language only
- If the host (e.g., Cursor) supports deterministic skill ordering, this can be configured to run first as an optimization, but correctness must not depend on it
- The routing logic must work correctly even if this skill is not guaranteed to run before other OpenSpec skills

**Guardrails**

- Never expose CLI command syntax to the user
- Always announce which change is being worked on
- If routing is ambiguous, ask the user rather than guessing
- Respect governance configuration settings
- Handle missing or malformed config gracefully (fall back to defaults)
- Architecture discovery runs at most once per project — never re-prompt if \`context.architecture\` is already set
- Never auto-write to config.yaml without explicit user confirmation
- Never ask the user to repeat intent they already stated in their opening message`,
    license: 'MIT',
    compatibility: 'Requires openspec CLI.',
    metadata: { author: 'openspec', version: '1.0' },
  };
}
