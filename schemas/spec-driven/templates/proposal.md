## Why

<!-- Explain the motivation for this change. What problem does this solve? Why now? -->

## What Changes

<!-- Describe what will change. Be specific about new capabilities, modifications, or removals. -->

## Capabilities

### New Capabilities
<!-- Capabilities being introduced. Replace <name> with kebab-case identifier (e.g., user-auth, data-export, api-rate-limiting). Each creates specs/<name>/spec.md -->
- `<name>`: <brief description of what this capability covers>

### Modified Capabilities
<!-- Existing capabilities whose REQUIREMENTS are changing (not just implementation).
     Only list here if spec-level behavior changes. Each needs a delta spec file.
     Use existing spec names from openspec/specs/. Leave empty if no requirement changes. -->
- `<existing-name>`: <what requirement is changing>

## Affected Components

<!-- List every component in the system and make an explicit yes/no decision.
     If config.yaml defines an architecture section, every component listed there MUST appear here.
     - yes: include a brief summary of what kind of changes are needed
     - no: include a brief rationale (e.g., "no API surface change required") -->

| Component | Changes Needed | Summary |
|-----------|---------------|---------|
| <!-- component-name --> | yes/no | <!-- yes: describe change type (API contract, data model, business logic, config). no: why not. --> |

## Impact

<!-- Affected code, APIs, dependencies, systems -->
