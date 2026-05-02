/**
 * SpecTools - Spec system tools for the AI
 *
 * Exposes spec creation, listing, and management as AI-callable tools.
 * These tools connect the AI chat to the spec workflow system.
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import * as vscode from 'vscode';
import { ToolDefinition } from '../../shared/types';

export class SpecTools {
  /**
   * Tool: Create a new spec
   * Allows the AI to initiate spec-driven development for a feature
   */
  public static getCreateSpecTool(): ToolDefinition {
    return {
      name: 'createSpec',
      description:
        'Create a new spec (specification document) for a feature or project. ' +
        'A spec consists of requirements.md, design.md, and tasks.md files stored in .kenikool/specs/<featureName>/. ' +
        'Use this when the user wants to plan, design, or build a new feature systematically. ' +
        'Workflow types: "requirements-first" (start with requirements then design), ' +
        '"design-first" (start with technical design then derive requirements), ' +
        '"bugfix" (for fixing bugs with formal bug condition methodology).',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          featureName: {
            type: 'string',
            description:
              'The feature name in kebab-case (e.g. "user-authentication", "payment-system"). ' +
              'This becomes the directory name under .kenikool/specs/.',
          },
          workflowType: {
            type: 'string',
            description:
              'The workflow type: "requirements-first" for new features starting from business needs, ' +
              '"design-first" for features where the technical approach is already clear, ' +
              '"bugfix" for fixing existing bugs.',
          },
          description: {
            type: 'string',
            description: 'Optional brief description of what this spec is for.',
          },
        },
        required: ['featureName', 'workflowType'],
      },
      handler: async (args: Record<string, unknown>) => {
        const featureName = args.featureName as string;
        const workflowType = args.workflowType as string;
        const description = (args.description as string) || '';

        try {
          const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
          if (!workspaceRoot) {
            return {
              success: false,
              error: 'No workspace folder is open. Please open a folder first.',
            };
          }

          const specDir = path.join(workspaceRoot, '.kenikool', 'specs', featureName);

          // Check if spec already exists
          try {
            await fs.access(specDir);
            return {
              success: false,
              error: `A spec named "${featureName}" already exists at .kenikool/specs/${featureName}`,
            };
          } catch {
            // Directory doesn't exist — good, proceed
          }

          // Create the spec directory
          await fs.mkdir(specDir, { recursive: true });

          // Write .config.kiro
          const config = {
            featureName,
            workflowType,
            description,
            specPath: specDir,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await fs.writeFile(
            path.join(specDir, '.config.kiro'),
            JSON.stringify(config, null, 2),
            'utf8'
          );

          // Create initial placeholder files based on workflow type
          const firstPhase =
            workflowType === 'design-first'
              ? 'design'
              : workflowType === 'bugfix'
                ? 'bugfix'
                : 'requirements';

          const requirementsContent = `# Requirements: ${featureName}\n\n**Status:** Draft\n**Created:** ${new Date().toISOString().split('T')[0]}\n\n## Overview\n\n${description || `Requirements for ${featureName}.`}\n\n## User Stories\n\n<!-- Add user stories here -->\n\n## Functional Requirements\n\n<!-- Add functional requirements here -->\n\n## Non-Functional Requirements\n\n<!-- Add non-functional requirements here -->\n`;

          const designContent = `# Design: ${featureName}\n\n**Status:** Draft\n**Created:** ${new Date().toISOString().split('T')[0]}\n\n## Architecture Overview\n\n<!-- Add architecture overview here -->\n\n## Components\n\n<!-- Add component descriptions here -->\n\n## Data Models\n\n<!-- Add data models here -->\n`;

          const tasksContent = `# Tasks: ${featureName}\n\n**Status:** Draft\n**Created:** ${new Date().toISOString().split('T')[0]}\n\n## Implementation Tasks\n\n<!-- Tasks will be generated from the design document -->\n`;

          const bugfixContent = `# Bugfix: ${featureName}\n\n**Status:** Draft\n**Created:** ${new Date().toISOString().split('T')[0]}\n\n## Bug Description\n\n${description || 'Describe the bug here.'}\n\n## Bug Condition C(X)\n\n<!-- Define the formal bug condition -->\n\n## Root Cause\n\n<!-- Identify the root cause -->\n\n## Fix Strategy\n\n<!-- Describe the fix approach -->\n`;

          if (workflowType === 'bugfix') {
            await fs.writeFile(path.join(specDir, 'bugfix.md'), bugfixContent, 'utf8');
          } else {
            await fs.writeFile(path.join(specDir, 'requirements.md'), requirementsContent, 'utf8');
          }
          await fs.writeFile(path.join(specDir, 'design.md'), designContent, 'utf8');
          await fs.writeFile(path.join(specDir, 'tasks.md'), tasksContent, 'utf8');

          return {
            success: true,
            data: {
              featureName,
              workflowType,
              specPath: `.kenikool/specs/${featureName}`,
              firstPhase,
              files:
                workflowType === 'bugfix'
                  ? ['bugfix.md', 'design.md', 'tasks.md']
                  : ['requirements.md', 'design.md', 'tasks.md'],
              message: `Spec "${featureName}" created successfully. Start with the ${firstPhase} document at .kenikool/specs/${featureName}/${firstPhase === 'bugfix' ? 'bugfix' : firstPhase}.md`,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: `Failed to create spec: ${error instanceof Error ? error.message : String(error)}`,
          };
        }
      },
    };
  }

  /**
   * Tool: List all existing specs
   */
  public static getListSpecsTool(): ToolDefinition {
    return {
      name: 'listSpecs',
      description:
        'List all existing specs in the workspace. Returns spec names, workflow types, and current status. ' +
        'Use this to check what specs already exist before creating a new one.',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {},
        required: [],
      },
      handler: async (_args: Record<string, unknown>) => {
        try {
          const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
          if (!workspaceRoot) {
            return { success: true, data: { specs: [], message: 'No workspace folder is open.' } };
          }

          const specsDir = path.join(workspaceRoot, '.kenikool', 'specs');

          try {
            await fs.access(specsDir);
          } catch {
            return {
              success: true,
              data: {
                specs: [],
                message: 'No specs directory found. No specs have been created yet.',
              },
            };
          }

          const entries = await fs.readdir(specsDir, { withFileTypes: true });
          const specs: Array<Record<string, unknown>> = [];

          for (const entry of entries) {
            if (!entry.isDirectory()) continue;

            const configPath = path.join(specsDir, entry.name, '.config.kiro');
            try {
              const configContent = await fs.readFile(configPath, 'utf8');
              const config = JSON.parse(configContent);
              specs.push({
                featureName: entry.name,
                workflowType: config.workflowType || 'unknown',
                description: config.description || '',
                createdAt: config.createdAt || '',
                specPath: `.kenikool/specs/${entry.name}`,
              });
            } catch {
              // No config file — still list it
              specs.push({
                featureName: entry.name,
                workflowType: 'unknown',
                specPath: `.kenikool/specs/${entry.name}`,
              });
            }
          }

          return {
            success: true,
            data: {
              specs,
              count: specs.length,
              message:
                specs.length === 0
                  ? 'No specs found in this workspace.'
                  : `Found ${specs.length} spec(s).`,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: `Failed to list specs: ${error instanceof Error ? error.message : String(error)}`,
          };
        }
      },
    };
  }

  /**
   * Tool: Get the content of a spec document
   */
  public static getReadSpecDocumentTool(): ToolDefinition {
    return {
      name: 'readSpecDocument',
      description:
        'Read the content of a spec document (requirements.md, design.md, tasks.md, or bugfix.md). ' +
        'Use this to review an existing spec before making changes or continuing work on it.',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          featureName: {
            type: 'string',
            description: 'The spec feature name (directory name under .kenikool/specs/).',
          },
          document: {
            type: 'string',
            description: 'Which document to read: "requirements", "design", "tasks", or "bugfix".',
          },
        },
        required: ['featureName', 'document'],
      },
      handler: async (args: Record<string, unknown>) => {
        const featureName = args.featureName as string;
        const document = args.document as string;

        try {
          const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
          if (!workspaceRoot) {
            return { success: false, error: 'No workspace folder is open.' };
          }

          const fileName = document === 'bugfix' ? 'bugfix.md' : `${document}.md`;
          const filePath = path.join(workspaceRoot, '.kenikool', 'specs', featureName, fileName);

          const content = await fs.readFile(filePath, 'utf8');
          return {
            success: true,
            data: {
              featureName,
              document,
              content,
              filePath: `.kenikool/specs/${featureName}/${fileName}`,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: `Could not read spec document: ${error instanceof Error ? error.message : String(error)}`,
          };
        }
      },
    };
  }

  /**
   * Tool: Update a spec document
   */
  public static getUpdateSpecDocumentTool(): ToolDefinition {
    return {
      name: 'updateSpecDocument',
      description:
        'Write or update the content of a spec document (requirements.md, design.md, tasks.md, or bugfix.md). ' +
        'Use this to fill in or improve a spec document after creating the spec.',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          featureName: {
            type: 'string',
            description: 'The spec feature name (directory name under .kenikool/specs/).',
          },
          document: {
            type: 'string',
            description:
              'Which document to update: "requirements", "design", "tasks", or "bugfix".',
          },
          content: {
            type: 'string',
            description: 'The full markdown content to write to the document.',
          },
        },
        required: ['featureName', 'document', 'content'],
      },
      handler: async (args: Record<string, unknown>) => {
        const featureName = args.featureName as string;
        const document = args.document as string;
        const content = args.content as string;

        try {
          const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
          if (!workspaceRoot) {
            return { success: false, error: 'No workspace folder is open.' };
          }

          const fileName = document === 'bugfix' ? 'bugfix.md' : `${document}.md`;
          const filePath = path.join(workspaceRoot, '.kenikool', 'specs', featureName, fileName);

          // Ensure the spec directory exists
          await fs.mkdir(path.dirname(filePath), { recursive: true });

          await fs.writeFile(filePath, content, 'utf8');

          return {
            success: true,
            data: {
              featureName,
              document,
              filePath: `.kenikool/specs/${featureName}/${fileName}`,
              message: `Successfully updated ${fileName} for spec "${featureName}".`,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: `Failed to update spec document: ${error instanceof Error ? error.message : String(error)}`,
          };
        }
      },
    };
  }
}
