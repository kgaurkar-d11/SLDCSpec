/**
 * Skill Template Workflow Modules
 *
 * Reverse-spec: read existing code and generate baseline specs describing current behavior.
 * Used for brownfield onboarding — creates authoritative specs BEFORE any changes are proposed.
 */
import type { SkillTemplate, CommandTemplate } from '../types.js';

function getReverseSpecInstructions(): string {
  return `Read existing code and generate a baseline spec describing its CURRENT behavior.

Use this for brownfield onboarding — before proposing any changes, capture what the system already does in spec format. These become authoritative specs that future proposals can reference as the starting state.

---

**Input**: A file path, directory, or component name from \`config.yaml context.architecture\`.

**Steps**

1. **Resolve the scope**

   If the input is a component name (matches a name in \`config.yaml context.architecture\`):
   - Check the config for a \`path\` field pointing to the component's root
   - If no path configured, ask the user where to find it:
     > "Where does <component-name> live? Provide a file path or directory."

   If the input is a file path or directory, use it directly.

   Derive a kebab-case capability name from the scope:
   - File: \`src/services/deployment_service.py\` → \`deployment-service\`
   - Directory: \`src/charts/fastapi-serve/\` → \`fastapi-serve\`
   - Component name: \`darwin-cluster-manager\` → \`darwin-cluster-manager\`

2. **Read and analyze the implementation**

   Read all relevant files in the scope. Look for:
   - **Exported functions / methods**: what they accept, what they return
   - **API endpoints / routes**: paths, methods, request/response shapes
   - **Data models / schemas**: fields, types, constraints
   - **Business logic branches**: conditions that produce different outcomes
   - **Configuration handled**: environment variables, YAML keys, flags
   - **Integration points**: calls to external services, emitted events, side effects

   For each meaningful behavior unit, note:
   - The trigger (WHEN condition)
   - The expected outcome (THEN result)

3. **Draft the spec in WHEN/THEN format**

   Organize under \`## Current Behavior\` (not \`## ADDED Requirements\` — this is a baseline, not a delta).

   Format:

   \`\`\`markdown
   ## Current Behavior

   ### Requirement: <descriptive name>
   <One sentence describing what the system does>

   #### Scenario: <scenario name>
   - **WHEN** <trigger condition>
   - **THEN** <expected outcome>
   \`\`\`

   Guidelines:
   - Use SHALL/MUST for normative statements
   - Cover the happy path AND key error/edge cases
   - Name requirements after capabilities, not implementation details
   - Each scenario should be independently testable
   - Aim for coverage of observable behavior, not internal mechanics

4. **Show the draft and confirm**

   Display the drafted spec and ask:
   > "This spec captures current behavior for <capability>. Does it look accurate?
   > Anything missing or incorrect?"

   Accept corrections before writing.

5. **Write to the authoritative specs folder**

   Write to \`openspec/specs/<capability>/spec.md\` — NOT to a change's delta folder.
   This is a baseline spec representing current state, not a proposed change.

   \`\`\`bash
   mkdir -p openspec/specs/<capability>
   \`\`\`

   Then write the spec file.

   If \`openspec/specs/<capability>/spec.md\` already exists:
   - Show a diff of what would be added/changed
   - Ask whether to merge (append new requirements) or overwrite

6. **Report completion**

   Display:
   \`\`\`
   ## Baseline Spec Created

   **Capability:** <capability>
   **File:** openspec/specs/<capability>/spec.md
   **Requirements:** N
   **Scenarios:** M

   This spec captures current behavior and can be referenced by future proposals.
   Run /opsx:propose to start a change that modifies this capability.
   \`\`\`

---

**Guardrails**
- This skill ONLY reads code and writes specs — it does NOT modify application code
- Write to \`openspec/specs/\` (authoritative), NOT \`openspec/changes/<name>/specs/\` (delta)
- Use \`## Current Behavior\` as the top-level section — not \`## ADDED Requirements\`
- Always confirm the draft with the user before writing
- If the scope is too large (whole repo), ask the user to narrow it to one component at a time
- If the code is unclear or ambiguous, say so in the spec: "behavior unclear from implementation"`;
}

export function getReverseSpecSkillTemplate(): SkillTemplate {
  return {
    name: 'openspec-reverse-spec',
    description: 'Generate baseline specs from existing code for brownfield onboarding. Use when the user wants to capture current system behavior as specs before proposing changes.',
    instructions: getReverseSpecInstructions(),
    license: 'MIT',
    compatibility: 'Requires openspec CLI.',
    metadata: { author: 'openspec', version: '1.0' },
  };
}

export function getOpsxReverseSpecCommandTemplate(): CommandTemplate {
  return {
    name: 'OPSX: Reverse Spec',
    description: 'Generate baseline specs from existing code for brownfield onboarding',
    category: 'Workflow',
    tags: ['workflow', 'brownfield', 'onboarding', 'specs'],
    content: getReverseSpecInstructions(),
  };
}
