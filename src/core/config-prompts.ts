import type { ProjectConfig } from './project-config.js';
import { DEFAULT_GOVERNANCE } from './project-config.js';

/**
 * Serialize config to YAML string with helpful comments.
 *
 * @param config - Partial config object (schema required, context/rules optional)
 * @returns YAML string ready to write to file
 */
export function serializeConfig(config: Partial<ProjectConfig>): string {
  const lines: string[] = [];

  // Schema (required)
  lines.push(`schema: ${config.schema}`);
  lines.push('');

  // Context section with comments
  lines.push('# Project context (optional but strongly recommended)');
  lines.push('# This is shown to AI when creating artifacts. Fill this in to ground AI');
  lines.push('# proposals, specs, and tasks in your actual system — not just your description of it.');
  lines.push('#');
  lines.push('# Two formats are supported:');
  lines.push('#');
  lines.push('# 1. Plain string (simple projects):');
  lines.push('# context: |');
  lines.push('#   Tech stack: TypeScript, React, Node.js');
  lines.push('#   We use conventional commits');
  lines.push('#   Domain: e-commerce platform');
  lines.push('#');
  lines.push('# 2. Structured (recommended for multi-service / brownfield projects):');
  lines.push('#    The "architecture" section is the primary mechanism for grounding AI');
  lines.push('#    artifact generation. Without it, the AI has no knowledge of which');
  lines.push('#    services exist, which orchestrate which, or where integration boundaries are.');
  lines.push('# context:');
  lines.push('#   description: |');
  lines.push('#     Tech stack: Python, FastAPI, Helm');
  lines.push('#     Domain: ML serving platform');
  lines.push('#   architecture:');
  lines.push('#     # Monorepo service (path = relative dir within this repo):');
  lines.push('#     - name: darwin-cluster-manager');
  lines.push('#       role: Helm chart orchestration — renders and applies cluster configs');
  lines.push('#       type: service');
  lines.push('#       path: ./charts/darwin-cluster-manager');
  lines.push('#       dependencies: [darwin-fastapi-serve]');
  lines.push('#     - name: darwin-fastapi-serve');
  lines.push('#       role: FastAPI Helm chart — the actual deployment template');
  lines.push('#       type: chart');
  lines.push('#       path: ./charts/darwin-fastapi-serve');
  lines.push('#     # External service (lives in a separate repo):');
  lines.push('#     - name: ml-serve-app');
  lines.push('#       role: API control plane — accepts deployment requests from users');
  lines.push('#       type: service');
  lines.push('#       external: true');
  lines.push('#       repo: https://github.com/org/ml-serve-app');
  lines.push('#       dependencies: [darwin-cluster-manager]');
  lines.push('');

  // Rules section with comments
  lines.push('# Per-artifact rules (optional)');
  lines.push('# Add custom rules for specific artifacts.');
  lines.push('# Two rule types are supported:');
  lines.push('#   advisory (default): hints passed to the AI while creating the artifact');
  lines.push('#   structural: the AI MUST verify this condition before marking the artifact done');
  lines.push('#');
  lines.push('# Plain strings are advisory by default (backward compatible):');
  lines.push('# rules:');
  lines.push('#   proposal:');
  lines.push('#     - Keep proposals under 500 words');
  lines.push('#     - Always include a "Non-goals" section');
  lines.push('#');
  lines.push('# Typed rules (advisory or structural):');
  lines.push('# rules:');
  lines.push('#   proposal:');
  lines.push('#     - Keep proposals under 500 words');
  lines.push('#     - text: "Must include Affected Components section for cross-component changes"');
  lines.push('#       type: structural');
  lines.push('#   tasks:');
  lines.push('#     - text: "Every yes-component must have a task group"');
  lines.push('#       type: structural');
  lines.push('');
  lines.push('# Governance defaults (enabled by default). Edit as needed.');
  lines.push('# proposeByDefault: true|false');
  lines.push('# resumeInNewChat: auto-if-single|always-ask|disabled');
  lines.push('# testingStrategy.default: tdd|test-last|prompt-each-time');
  lines.push('# stageApprovals.<gate>: true enforces a required human approval file');
  lines.push('# approvalFiles.<gate>: relative path under openspec/changes/<change>/');
  lines.push('governance:');
  lines.push(`  proposeByDefault: ${DEFAULT_GOVERNANCE.proposeByDefault}`);
  lines.push(`  resumeInNewChat: ${DEFAULT_GOVERNANCE.resumeInNewChat}`);
  lines.push('  testingStrategy:');
  lines.push(`    default: ${DEFAULT_GOVERNANCE.testingStrategy.default}`);
  lines.push(
    `    requireApprovalForTestLast: ${DEFAULT_GOVERNANCE.testingStrategy.requireApprovalForTestLast}`
  );
  lines.push('  stageApprovals:');
  lines.push(`    requirements: ${DEFAULT_GOVERNANCE.stageApprovals.requirements}`);
  lines.push(`    designTasks: ${DEFAULT_GOVERNANCE.stageApprovals.designTasks}`);
  lines.push(`    beforeApply: ${DEFAULT_GOVERNANCE.stageApprovals.beforeApply}`);
  lines.push(`    beforeArchive: ${DEFAULT_GOVERNANCE.stageApprovals.beforeArchive}`);
  lines.push(`    deployChecklist: ${DEFAULT_GOVERNANCE.stageApprovals.deployChecklist}`);
  lines.push(`    testLastOverride: ${DEFAULT_GOVERNANCE.stageApprovals.testLastOverride}`);
  lines.push('  approvalFiles:');
  lines.push(`    requirements: ${DEFAULT_GOVERNANCE.approvalFiles.requirements}`);
  lines.push(`    designTasks: ${DEFAULT_GOVERNANCE.approvalFiles.designTasks}`);
  lines.push(`    beforeApply: ${DEFAULT_GOVERNANCE.approvalFiles.beforeApply}`);
  lines.push(`    beforeArchive: ${DEFAULT_GOVERNANCE.approvalFiles.beforeArchive}`);
  lines.push(`    deployChecklist: ${DEFAULT_GOVERNANCE.approvalFiles.deployChecklist}`);
  lines.push(`    testLastOverride: ${DEFAULT_GOVERNANCE.approvalFiles.testLastOverride}`);

  return lines.join('\n') + '\n';
}
