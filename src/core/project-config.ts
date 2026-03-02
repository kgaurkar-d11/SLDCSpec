import { existsSync, readFileSync, statSync } from 'fs';
import path from 'path';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

/**
 * A single component in the project architecture topology.
 */
export const ArchitectureComponentSchema = z.object({
  name: z.string().min(1).describe('Component identifier (e.g., "ml-serve-app")'),
  role: z.string().min(1).describe('Human-readable role description'),
  type: z.string().optional().describe('Component type (e.g., "service", "chart", "library")'),
  dependencies: z
    .array(z.string())
    .optional()
    .describe('Names of components this component depends on'),
  // Monorepo: path to this component's root directory relative to the repo root
  path: z.string().optional().describe('Path to component root relative to repo root (monorepo)'),
  // Cross-repo: marks a component that lives in a separate repository
  external: z.boolean().optional().describe('True if this component lives in a separate repository'),
  repo: z.string().optional().describe('Repository URL or identifier for external components'),
});

export type ArchitectureComponent = z.infer<typeof ArchitectureComponentSchema>;

/**
 * A single rule entry — either a bare advisory string (legacy) or a typed object.
 *
 * - `advisory` (default): passed to the AI as a hint; guides what it writes
 * - `structural`: the AI MUST verify this condition before marking the artifact done;
 *   surfaced as a distinct field in ArtifactInstructions so skills can enforce it
 */
export const RuleEntrySchema = z.union([
  z.string().min(1),
  z.object({
    text: z.string().min(1).describe('The rule text'),
    type: z.enum(['advisory', 'structural']).describe('advisory: hint; structural: enforced check'),
  }),
]);

export type RuleEntry = z.infer<typeof RuleEntrySchema>;

/**
 * Structured project context with explicit architecture topology.
 * Allows the AI to understand which services/components exist and how they relate.
 */
export const StructuredContextSchema = z.object({
  description: z
    .string()
    .optional()
    .describe('Free-form project description (tech stack, conventions, domain knowledge)'),
  architecture: z
    .array(ArchitectureComponentSchema)
    .optional()
    .describe('Component topology: services, charts, libraries and their dependencies'),
});

export type StructuredContext = z.infer<typeof StructuredContextSchema>;

/**
 * Zod schema for project configuration.
 *
 * Purpose:
 * 1. Documentation - clearly defines the config file structure
 * 2. Type safety - TypeScript infers ProjectConfig type from schema
 * 3. Runtime validation - uses safeParse() for resilient field-by-field validation
 *
 * Why Zod over manual validation:
 * - Helps understand OpenSpec's data interfaces at a glance
 * - Single source of truth for type and validation
 * - Consistent with other OpenSpec schemas
 */
export const ProjectConfigSchema = z.object({
  // Required: which schema to use (e.g., "spec-driven", or project-local schema name)
  schema: z
    .string()
    .min(1)
    .describe('The workflow schema to use (e.g., "spec-driven")'),

  // Optional: project context (injected into all artifact instructions)
  // Accepts either a plain string (legacy) or a structured object with description + architecture.
  // Max size: 50KB (enforced during parsing on the serialized form)
  context: z
    .union([z.string(), StructuredContextSchema])
    .optional()
    .describe('Project context injected into all artifact instructions'),

  // Optional: per-artifact rules (additive to schema's built-in guidance).
  // Each rule is either a plain string (advisory hint) or { text, type } for typed enforcement.
  rules: z
    .record(
      z.string(), // artifact ID
      z.array(RuleEntrySchema) // list of advisory or structural rules
    )
    .optional()
    .describe('Per-artifact rules, keyed by artifact ID'),

  // Optional: governance controls for autopilot behavior and HITL gates
  governance: z
    .object({
      proposeByDefault: z.boolean().optional(),
      resumeInNewChat: z.enum(['auto-if-single', 'always-ask', 'disabled']).optional(),
      testingStrategy: z
        .object({
          default: z.enum(['tdd', 'test-last', 'prompt-each-time']).optional(),
          requireApprovalForTestLast: z.boolean().optional(),
        })
        .optional(),
      stageApprovals: z
        .object({
          requirements: z.boolean().optional(),
          designTasks: z.boolean().optional(),
          beforeApply: z.boolean().optional(),
          beforeArchive: z.boolean().optional(),
          deployChecklist: z.boolean().optional(),
          testLastOverride: z.boolean().optional(),
        })
        .optional(),
      approvalFiles: z
        .object({
          requirements: z.string().optional(),
          designTasks: z.string().optional(),
          beforeApply: z.string().optional(),
          beforeArchive: z.string().optional(),
          deployChecklist: z.string().optional(),
          testLastOverride: z.string().optional(),
        })
        .optional(),
    })
    .optional()
    .describe('Governance settings for autopilot behavior and human approvals'),
});

export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;
export type GovernanceConfig = NonNullable<ProjectConfig['governance']>;
export type GovernanceStage = keyof NonNullable<GovernanceConfig['stageApprovals']>;
export interface ResolvedGovernance {
  proposeByDefault: boolean;
  resumeInNewChat: 'auto-if-single' | 'always-ask' | 'disabled';
  testingStrategy: {
    default: 'tdd' | 'test-last' | 'prompt-each-time';
    requireApprovalForTestLast: boolean;
  };
  stageApprovals: {
    requirements: boolean;
    designTasks: boolean;
    beforeApply: boolean;
    beforeArchive: boolean;
    deployChecklist: boolean;
    testLastOverride: boolean;
  };
  approvalFiles: {
    requirements: string;
    designTasks: string;
    beforeApply: string;
    beforeArchive: string;
    deployChecklist: string;
    testLastOverride: string;
  };
}

const MAX_CONTEXT_SIZE = 50 * 1024; // 50KB hard limit

export const DEFAULT_GOVERNANCE: ResolvedGovernance = {
  proposeByDefault: true,
  resumeInNewChat: 'auto-if-single',
  testingStrategy: {
    default: 'tdd',
    requireApprovalForTestLast: true,
  },
  stageApprovals: {
    requirements: false,
    designTasks: false,
    beforeApply: false,
    beforeArchive: false,
    deployChecklist: false,
    testLastOverride: false,
  },
  approvalFiles: {
    requirements: 'approvals/requirements-approved.md',
    designTasks: 'approvals/design-and-tasks-approved.md',
    beforeApply: 'approvals/before-apply-approved.md',
    beforeArchive: 'approvals/before-archive-approved.md',
    deployChecklist: 'approvals/deploy-checklist-approved.md',
    testLastOverride: 'approvals/test-last-override-approved.md',
  },
};

/**
 * Read and parse openspec/config.yaml from project root.
 * Uses resilient parsing - validates each field independently using Zod safeParse.
 * Returns null if file doesn't exist.
 * Returns partial config if some fields are invalid (with warnings).
 *
 * Performance note (Jan 2025):
 * Benchmarks showed direct file reads are fast enough without caching:
 * - Typical config (1KB): ~0.5ms per read
 * - Large config (50KB): ~1.6ms per read
 * - Missing config: ~0.01ms per read
 * Config is read 1-2 times per command (schema resolution + instruction loading),
 * adding ~1-3ms total overhead. Caching would add complexity (mtime checks,
 * invalidation logic) for negligible benefit. Direct reads also ensure config
 * changes are reflected immediately without stale cache issues.
 *
 * @param projectRoot - The root directory of the project (where `openspec/` lives)
 * @returns Parsed config or null if file doesn't exist
 */
export function readProjectConfig(projectRoot: string): ProjectConfig | null {
  // Try both .yaml and .yml, prefer .yaml
  let configPath = path.join(projectRoot, 'openspec', 'config.yaml');
  if (!existsSync(configPath)) {
    configPath = path.join(projectRoot, 'openspec', 'config.yml');
    if (!existsSync(configPath)) {
      return null; // No config is OK
    }
  }

  try {
    const content = readFileSync(configPath, 'utf-8');
    const raw = parseYaml(content);

    if (!raw || typeof raw !== 'object') {
      console.warn(`openspec/config.yaml is not a valid YAML object`);
      return null;
    }

    const config: Partial<ProjectConfig> = {};

    // Parse schema field using Zod
    const schemaField = z.string().min(1);
    const schemaResult = schemaField.safeParse(raw.schema);
    if (schemaResult.success) {
      config.schema = schemaResult.data;
    } else if (raw.schema !== undefined) {
      console.warn(`Invalid 'schema' field in config (must be non-empty string)`);
    }

    // Parse context field with size limit
    // Accepts plain string (legacy) or structured object { description?, architecture? }
    if (raw.context !== undefined) {
      const stringResult = z.string().safeParse(raw.context);
      const structuredResult = StructuredContextSchema.safeParse(raw.context);

      if (stringResult.success) {
        const contextSize = Buffer.byteLength(stringResult.data, 'utf-8');
        if (contextSize > MAX_CONTEXT_SIZE) {
          console.warn(
            `Context too large (${(contextSize / 1024).toFixed(1)}KB, limit: ${MAX_CONTEXT_SIZE / 1024}KB)`
          );
          console.warn(`Ignoring context field`);
        } else {
          config.context = stringResult.data;
        }
      } else if (structuredResult.success) {
        const serialized = JSON.stringify(structuredResult.data);
        const contextSize = Buffer.byteLength(serialized, 'utf-8');
        if (contextSize > MAX_CONTEXT_SIZE) {
          console.warn(
            `Context too large (${(contextSize / 1024).toFixed(1)}KB, limit: ${MAX_CONTEXT_SIZE / 1024}KB)`
          );
          console.warn(`Ignoring context field`);
        } else {
          config.context = structuredResult.data;
        }
      } else {
        console.warn(`Invalid 'context' field in config (must be a string or { description, architecture } object)`);
      }
    }

    // Parse rules field using Zod.
    // Each rule entry is either a plain string (advisory) or { text, type } object.
    if (raw.rules !== undefined) {
      // First check if it's an object structure (guard against null since typeof null === 'object')
      if (typeof raw.rules === 'object' && raw.rules !== null && !Array.isArray(raw.rules)) {
        const parsedRules: Record<string, RuleEntry[]> = {};
        let hasValidRules = false;

        for (const [artifactId, rules] of Object.entries(raw.rules)) {
          if (!Array.isArray(rules)) {
            console.warn(
              `Rules for '${artifactId}' must be an array of strings or rule objects, ignoring this artifact's rules`
            );
            continue;
          }

          const validRules: RuleEntry[] = [];
          let skipped = 0;

          for (const rule of rules) {
            const result = RuleEntrySchema.safeParse(rule);
            if (result.success) {
              validRules.push(result.data);
            } else {
              skipped++;
            }
          }

          if (skipped > 0) {
            console.warn(
              `Some rules for '${artifactId}' are empty strings, ignoring them`
            );
          }

          if (validRules.length > 0) {
            parsedRules[artifactId] = validRules;
            hasValidRules = true;
          }
        }

        if (hasValidRules) {
          config.rules = parsedRules;
        }
      } else {
        console.warn(`Invalid 'rules' field in config (must be object)`);
      }
    }

    // Parse governance field using resilient nested checks
    if (raw.governance !== undefined) {
      if (typeof raw.governance === 'object' && raw.governance !== null && !Array.isArray(raw.governance)) {
        const governance: NonNullable<ProjectConfig['governance']> = {};
        const gov = raw.governance as Record<string, unknown>;

        const proposeByDefaultResult = z.boolean().safeParse(gov.proposeByDefault);
        if (gov.proposeByDefault !== undefined) {
          if (proposeByDefaultResult.success) {
            governance.proposeByDefault = proposeByDefaultResult.data;
          } else {
            console.warn(`Invalid 'governance.proposeByDefault' field in config (must be boolean)`);
          }
        }

        const resumeResult = z.enum(['auto-if-single', 'always-ask', 'disabled']).safeParse(gov.resumeInNewChat);
        if (gov.resumeInNewChat !== undefined) {
          if (resumeResult.success) {
            governance.resumeInNewChat = resumeResult.data;
          } else {
            console.warn(
              `Invalid 'governance.resumeInNewChat' field in config (must be one of: auto-if-single, always-ask, disabled)`
            );
          }
        }

        if (gov.testingStrategy !== undefined) {
          if (
            typeof gov.testingStrategy === 'object' &&
            gov.testingStrategy !== null &&
            !Array.isArray(gov.testingStrategy)
          ) {
            const testingStrategy: NonNullable<NonNullable<ProjectConfig['governance']>['testingStrategy']> = {};
            const testing = gov.testingStrategy as Record<string, unknown>;

            const strategyDefaultResult = z
              .enum(['tdd', 'test-last', 'prompt-each-time'])
              .safeParse(testing.default);
            if (testing.default !== undefined) {
              if (strategyDefaultResult.success) {
                testingStrategy.default = strategyDefaultResult.data;
              } else {
                console.warn(
                  `Invalid 'governance.testingStrategy.default' field in config (must be one of: tdd, test-last, prompt-each-time)`
                );
              }
            }

            const requireApprovalResult = z
              .boolean()
              .safeParse(testing.requireApprovalForTestLast);
            if (testing.requireApprovalForTestLast !== undefined) {
              if (requireApprovalResult.success) {
                testingStrategy.requireApprovalForTestLast = requireApprovalResult.data;
              } else {
                console.warn(
                  `Invalid 'governance.testingStrategy.requireApprovalForTestLast' field in config (must be boolean)`
                );
              }
            }

            if (Object.keys(testingStrategy).length > 0) {
              governance.testingStrategy = testingStrategy;
            }
          } else {
            console.warn(`Invalid 'governance.testingStrategy' field in config (must be object)`);
          }
        }

        const parseStringMap = (
          value: unknown,
          fieldName: string
        ): Record<string, string> | null => {
          if (value === undefined) return null;
          if (typeof value !== 'object' || value === null || Array.isArray(value)) {
            console.warn(`Invalid '${fieldName}' field in config (must be object)`);
            return null;
          }
          const result: Record<string, string> = {};
          for (const [k, v] of Object.entries(value)) {
            const parsed = z.string().safeParse(v);
            if (parsed.success) {
              result[k] = parsed.data;
            } else {
              console.warn(`Invalid '${fieldName}.${k}' field in config (must be string)`);
            }
          }
          return result;
        };

        const parseBooleanMap = (
          value: unknown,
          fieldName: string
        ): Record<string, boolean> | null => {
          if (value === undefined) return null;
          if (typeof value !== 'object' || value === null || Array.isArray(value)) {
            console.warn(`Invalid '${fieldName}' field in config (must be object)`);
            return null;
          }
          const result: Record<string, boolean> = {};
          for (const [k, v] of Object.entries(value)) {
            const parsed = z.boolean().safeParse(v);
            if (parsed.success) {
              result[k] = parsed.data;
            } else {
              console.warn(`Invalid '${fieldName}.${k}' field in config (must be boolean)`);
            }
          }
          return result;
        };

        const stageApprovals = parseBooleanMap(gov.stageApprovals, 'governance.stageApprovals');
        if (stageApprovals && Object.keys(stageApprovals).length > 0) {
          governance.stageApprovals = stageApprovals as NonNullable<
            NonNullable<ProjectConfig['governance']>['stageApprovals']
          >;
        }

        const approvalFiles = parseStringMap(gov.approvalFiles, 'governance.approvalFiles');
        if (approvalFiles && Object.keys(approvalFiles).length > 0) {
          governance.approvalFiles = approvalFiles as NonNullable<
            NonNullable<ProjectConfig['governance']>['approvalFiles']
          >;
        }

        if (Object.keys(governance).length > 0) {
          config.governance = governance;
        }
      } else {
        console.warn(`Invalid 'governance' field in config (must be object)`);
      }
    }

    // Return partial config even if some fields failed
    return Object.keys(config).length > 0 ? (config as ProjectConfig) : null;
  } catch (error) {
    console.warn(`Failed to parse openspec/config.yaml:`, error);
    return null;
  }
}

export function getGovernanceConfig(config: ProjectConfig | null): ResolvedGovernance {
  const governance = config?.governance;
  return {
    proposeByDefault: governance?.proposeByDefault ?? DEFAULT_GOVERNANCE.proposeByDefault,
    resumeInNewChat: governance?.resumeInNewChat ?? DEFAULT_GOVERNANCE.resumeInNewChat,
    testingStrategy: {
      default: governance?.testingStrategy?.default ?? DEFAULT_GOVERNANCE.testingStrategy.default,
      requireApprovalForTestLast:
        governance?.testingStrategy?.requireApprovalForTestLast ??
        DEFAULT_GOVERNANCE.testingStrategy.requireApprovalForTestLast,
    },
    stageApprovals: {
      requirements: governance?.stageApprovals?.requirements ?? DEFAULT_GOVERNANCE.stageApprovals.requirements,
      designTasks: governance?.stageApprovals?.designTasks ?? DEFAULT_GOVERNANCE.stageApprovals.designTasks,
      beforeApply: governance?.stageApprovals?.beforeApply ?? DEFAULT_GOVERNANCE.stageApprovals.beforeApply,
      beforeArchive: governance?.stageApprovals?.beforeArchive ?? DEFAULT_GOVERNANCE.stageApprovals.beforeArchive,
      deployChecklist:
        governance?.stageApprovals?.deployChecklist ?? DEFAULT_GOVERNANCE.stageApprovals.deployChecklist,
      testLastOverride:
        governance?.stageApprovals?.testLastOverride ?? DEFAULT_GOVERNANCE.stageApprovals.testLastOverride,
    },
    approvalFiles: {
      requirements: governance?.approvalFiles?.requirements ?? DEFAULT_GOVERNANCE.approvalFiles.requirements,
      designTasks: governance?.approvalFiles?.designTasks ?? DEFAULT_GOVERNANCE.approvalFiles.designTasks,
      beforeApply: governance?.approvalFiles?.beforeApply ?? DEFAULT_GOVERNANCE.approvalFiles.beforeApply,
      beforeArchive: governance?.approvalFiles?.beforeArchive ?? DEFAULT_GOVERNANCE.approvalFiles.beforeArchive,
      deployChecklist:
        governance?.approvalFiles?.deployChecklist ?? DEFAULT_GOVERNANCE.approvalFiles.deployChecklist,
      testLastOverride:
        governance?.approvalFiles?.testLastOverride ?? DEFAULT_GOVERNANCE.approvalFiles.testLastOverride,
    },
  };
}

/**
 * Extract the text of advisory rules for a given artifact.
 * Advisory rules are bare strings or { type: 'advisory', text } entries.
 * Returns undefined if no advisory rules exist for the artifact.
 */
export function getAdvisoryRules(
  config: ProjectConfig | null,
  artifactId: string
): string[] | undefined {
  const entries = config?.rules?.[artifactId];
  if (!entries || entries.length === 0) return undefined;
  const advisory = entries
    .filter((r) => typeof r === 'string' || r.type === 'advisory')
    .map((r) => (typeof r === 'string' ? r : r.text));
  return advisory.length > 0 ? advisory : undefined;
}

/**
 * Extract the text of structural rules for a given artifact.
 * Structural rules are { type: 'structural', text } entries.
 * Returns undefined if no structural rules exist for the artifact.
 */
export function getStructuralRules(
  config: ProjectConfig | null,
  artifactId: string
): string[] | undefined {
  const entries = config?.rules?.[artifactId];
  if (!entries || entries.length === 0) return undefined;
  const structural = entries
    .filter((r): r is { text: string; type: 'structural' } => typeof r !== 'string' && r.type === 'structural')
    .map((r) => r.text);
  return structural.length > 0 ? structural : undefined;
}

/**
 * Validate artifact IDs in rules against a schema's artifacts.
 * Called during instruction loading (when schema is known).
 * Returns warnings for unknown artifact IDs.
 *
 * @param rules - The rules object from config
 * @param validArtifactIds - Set of valid artifact IDs from the schema
 * @param schemaName - Name of the schema for error messages
 * @returns Array of warning messages for unknown artifact IDs
 */
export function validateConfigRules(
  rules: Record<string, RuleEntry[]>,
  validArtifactIds: Set<string>,
  schemaName: string
): string[] {
  const warnings: string[] = [];

  for (const artifactId of Object.keys(rules)) {
    if (!validArtifactIds.has(artifactId)) {
      const validIds = Array.from(validArtifactIds).sort().join(', ');
      warnings.push(
        `Unknown artifact ID in rules: "${artifactId}". ` +
          `Valid IDs for schema "${schemaName}": ${validIds}`
      );
    }
  }

  return warnings;
}

/**
 * Serialize project context to a flat string suitable for injection into AI instructions.
 *
 * - Plain string context is returned as-is.
 * - Structured context is rendered as a human-readable text block with an explicit
 *   architecture topology section so the AI understands which components exist and
 *   how they relate.
 *
 * Returns undefined if context is absent.
 */
export function serializeContextForInstructions(
  context: ProjectConfig['context']
): string | undefined {
  if (context === undefined) return undefined;
  if (typeof context === 'string') return context.trim() || undefined;

  const lines: string[] = [];

  if (context.description) {
    lines.push(context.description.trim());
  }

  if (context.architecture && context.architecture.length > 0) {
    lines.push('');
    lines.push('Architecture topology:');
    for (const component of context.architecture) {
      const typePart = component.type ? ` [${component.type}]` : '';
      const externalPart = component.external ? ' [EXTERNAL]' : '';
      lines.push(`- ${component.name}${typePart}${externalPart}: ${component.role}`);
      if (component.path) {
        lines.push(`  path: ${component.path}`);
      }
      if (component.repo) {
        lines.push(`  repo: ${component.repo}`);
      }
      if (component.dependencies && component.dependencies.length > 0) {
        lines.push(`  depends on: ${component.dependencies.join(', ')}`);
      }
    }
  }

  const result = lines.join('\n').trim();
  return result || undefined;
}

/**
 * Extract the list of component names from the project config's architecture topology.
 * Returns an empty array if no structured architecture is defined.
 */
export function getArchitectureComponents(config: ProjectConfig | null): ArchitectureComponent[] {
  if (!config?.context) return [];
  if (typeof config.context === 'string') return [];
  return config.context.architecture ?? [];
}

/**
 * Suggest valid schema names when user provides invalid schema.
 * Uses fuzzy matching to find similar names.
 *
 * @param invalidSchemaName - The invalid schema name from config
 * @param availableSchemas - List of available schemas with their type (built-in or project-local)
 * @returns Error message with suggestions and available schemas
 */
export function suggestSchemas(
  invalidSchemaName: string,
  availableSchemas: { name: string; isBuiltIn: boolean }[]
): string {
  // Simple fuzzy match: Levenshtein distance
  function levenshtein(a: string, b: string): number {
    const matrix: number[][] = [];
    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    return matrix[b.length][a.length];
  }

  // Find closest matches (distance <= 3)
  const suggestions = availableSchemas
    .map((s) => ({ ...s, distance: levenshtein(invalidSchemaName, s.name) }))
    .filter((s) => s.distance <= 3)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3);

  const builtIn = availableSchemas.filter((s) => s.isBuiltIn).map((s) => s.name);
  const projectLocal = availableSchemas.filter((s) => !s.isBuiltIn).map((s) => s.name);

  let message = `Schema '${invalidSchemaName}' not found in openspec/config.yaml\n\n`;

  if (suggestions.length > 0) {
    message += `Did you mean one of these?\n`;
    suggestions.forEach((s) => {
      const type = s.isBuiltIn ? 'built-in' : 'project-local';
      message += `  - ${s.name} (${type})\n`;
    });
    message += '\n';
  }

  message += `Available schemas:\n`;
  if (builtIn.length > 0) {
    message += `  Built-in: ${builtIn.join(', ')}\n`;
  }
  if (projectLocal.length > 0) {
    message += `  Project-local: ${projectLocal.join(', ')}\n`;
  } else {
    message += `  Project-local: (none found)\n`;
  }

  message += `\nFix: Edit openspec/config.yaml and change 'schema: ${invalidSchemaName}' to a valid schema name`;

  return message;
}
