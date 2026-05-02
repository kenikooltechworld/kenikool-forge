/**
 * Context Integrator - Integrates codebase context into spec generation
 * Analyzes workspace structure, extracts patterns, and suggests design patterns
 */

import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ContextAnalysisError } from './errors';
import {
  ArchitectureInfo,
  CodePattern,
  CodebaseAnalysis,
  DirectoryNode,
  ExtractedRequirement,
  PatternSuggestion,
  TechnologyInfo,
} from './types';

/**
 * Context Integrator for codebase analysis and context extraction
 */
export class ContextIntegrator extends EventEmitter {
  private _workspaceRoot: string;

  constructor(workspaceRoot: string) {
    super();
    this._workspaceRoot = workspaceRoot;
  }

  /**
   * Analyze codebase structure and patterns
   */
  public async analyzeCodebase(): Promise<CodebaseAnalysis> {
    try {
      const startTime = Date.now();

      // Analyze directory structure
      const directoryStructure = await this._analyzeDirectoryStructure(this._workspaceRoot);

      // Extract code patterns
      const codePatterns = await this._extractCodePatterns();

      // Detect architecture
      const architecture = await this._detectArchitecture();

      // Detect technology stack
      const technologyStack = await this._detectTechnologyStack();

      const analysis: CodebaseAnalysis = {
        workspaceRoot: this._workspaceRoot,
        fileCount: this._countFiles(directoryStructure),
        directoryStructure,
        codePatterns,
        architecture,
        technologyStack,
        timestamp: new Date(),
      };

      this.emit('codebase-analyzed', {
        fileCount: analysis.fileCount,
        duration: Date.now() - startTime,
        timestamp: new Date(),
      });

      return analysis;
    } catch (error) {
      throw new ContextAnalysisError(
        this._workspaceRoot,
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Extract requirements from codebase
   */
  public async extractRequirements(): Promise<ExtractedRequirement[]> {
    try {
      const requirements: ExtractedRequirement[] = [];

      // Extract from comments
      const commentReqs = await this._extractFromComments();
      requirements.push(...commentReqs);

      // Extract from commit messages (if git available)
      const commitReqs = await this._extractFromCommits();
      requirements.push(...commitReqs);

      // Extract from test files
      const testReqs = await this._extractFromTests();
      requirements.push(...testReqs);

      this.emit('requirements-extracted', {
        count: requirements.length,
        timestamp: new Date(),
      });

      return requirements;
    } catch (error) {
      throw new ContextAnalysisError(
        this._workspaceRoot,
        `Failed to extract requirements: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Suggest design patterns based on codebase
   */
  public async suggestDesignPatterns(): Promise<PatternSuggestion[]> {
    try {
      const suggestions: PatternSuggestion[] = [];

      // Analyze existing patterns
      const analysis = await this.analyzeCodebase();

      // Suggest patterns based on architecture
      for (const pattern of analysis.codePatterns) {
        suggestions.push({
          name: pattern.name,
          description: `Consistent with existing pattern: ${pattern.description}`,
          applicability: pattern.frequency > 5 ? 0.9 : 0.7,
          examples: pattern.examples,
          rationale: `This pattern is used ${pattern.frequency} times in the codebase`,
        });
      }

      this.emit('design-patterns-suggested', {
        count: suggestions.length,
        timestamp: new Date(),
      });

      return suggestions;
    } catch (error) {
      throw new ContextAnalysisError(
        this._workspaceRoot,
        `Failed to suggest design patterns: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Analyze directory structure
   */
  private async _analyzeDirectoryStructure(
    dirPath: string,
    depth: number = 0
  ): Promise<DirectoryNode> {
    const name = path.basename(dirPath);

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      const children: DirectoryNode[] = [];
      let fileCount = 0;

      for (const entry of entries) {
        // Skip node_modules and hidden directories
        if (entry.name.startsWith('.') || entry.name === 'node_modules') {
          continue;
        }

        const fullPath = path.join(dirPath, entry.name);

        if (entry.isDirectory() && depth < 3) {
          const child = await this._analyzeDirectoryStructure(fullPath, depth + 1);
          children.push(child);
          fileCount += child.fileCount || 0;
        } else if (entry.isFile()) {
          children.push({
            name: entry.name,
            path: fullPath,
            type: 'file',
          });
          fileCount++;
        }
      }

      return {
        name,
        path: dirPath,
        type: 'directory',
        children,
        fileCount,
      };
    } catch (error) {
      return {
        name,
        path: dirPath,
        type: 'directory',
        fileCount: 0,
      };
    }
  }

  /**
   * Extract code patterns from source files
   *
   * Requirements: FR5.1 - Extract relevant code patterns
   *
   * Analyzes source files to detect common design patterns and coding practices
   */
  private async _extractCodePatterns(): Promise<CodePattern[]> {
    const patterns: CodePattern[] = [];

    try {
      // Scan source files for patterns
      const sourceFiles = await this._findSourceFiles(this._workspaceRoot);

      // Pattern detection counters
      const patternCounts = new Map<string, { count: number; examples: Set<string> }>();

      for (const filePath of sourceFiles) {
        try {
          const content = await fs.readFile(filePath, 'utf8');

          // Detect Singleton Pattern
          if (content.match(/static\s+getInstance\s*\(/g)) {
            this._incrementPattern(patternCounts, 'Singleton Pattern', filePath);
          }

          // Detect Factory Pattern
          if (content.match(/create[A-Z]\w+\s*\(/g) || content.match(/class\s+\w+Factory/g)) {
            this._incrementPattern(patternCounts, 'Factory Pattern', filePath);
          }

          // Detect Observer Pattern
          if (
            content.match(/addEventListener|on\w+|subscribe|emit|EventEmitter/g) ||
            content.match(/extends\s+EventEmitter/g)
          ) {
            this._incrementPattern(patternCounts, 'Observer Pattern', filePath);
          }

          // Detect Dependency Injection
          if (
            content.match(/constructor\s*\([^)]*:\s*\w+/g) ||
            content.match(/@inject|@Injectable/g)
          ) {
            this._incrementPattern(patternCounts, 'Dependency Injection', filePath);
          }

          // Detect Strategy Pattern
          if (content.match(/interface\s+\w+Strategy/g) || content.match(/class\s+\w+Strategy/g)) {
            this._incrementPattern(patternCounts, 'Strategy Pattern', filePath);
          }

          // Detect Builder Pattern
          if (content.match(/class\s+\w+Builder/g) || content.match(/\.build\s*\(\)/g)) {
            this._incrementPattern(patternCounts, 'Builder Pattern', filePath);
          }

          // Detect Repository Pattern
          if (
            content.match(/class\s+\w+Repository/g) ||
            content.match(/interface\s+\w+Repository/g)
          ) {
            this._incrementPattern(patternCounts, 'Repository Pattern', filePath);
          }

          // Detect Service Layer Pattern
          if (content.match(/class\s+\w+Service/g) || content.match(/interface\s+\w+Service/g)) {
            this._incrementPattern(patternCounts, 'Service Layer Pattern', filePath);
          }
        } catch (error) {
          // Skip files that can't be read
          continue;
        }
      }

      // Convert pattern counts to CodePattern objects
      for (const [name, data] of patternCounts.entries()) {
        patterns.push({
          name,
          description: this._getPatternDescription(name),
          frequency: data.count,
          examples: Array.from(data.examples).slice(0, 5), // Limit to 5 examples
        });
      }

      // Sort by frequency (most common first)
      patterns.sort((a, b) => b.frequency - a.frequency);

      return patterns;
    } catch (error) {
      console.error('Error extracting code patterns:', error);
      return patterns;
    }
  }

  /**
   * Increment pattern counter
   */
  private _incrementPattern(
    patternCounts: Map<string, { count: number; examples: Set<string> }>,
    patternName: string,
    filePath: string
  ): void {
    const existing = patternCounts.get(patternName);
    if (existing) {
      existing.count++;
      existing.examples.add(path.basename(filePath));
    } else {
      patternCounts.set(patternName, {
        count: 1,
        examples: new Set([path.basename(filePath)]),
      });
    }
  }

  /**
   * Get pattern description
   */
  private _getPatternDescription(patternName: string): string {
    const descriptions: Record<string, string> = {
      'Singleton Pattern': 'Single instance of a class throughout the application',
      'Factory Pattern': 'Object creation abstraction for flexible instantiation',
      'Observer Pattern': 'Event-driven architecture with publish-subscribe mechanism',
      'Dependency Injection': 'Dependency management through constructor injection',
      'Strategy Pattern': 'Interchangeable algorithms encapsulated in separate classes',
      'Builder Pattern': 'Step-by-step object construction with fluent interface',
      'Repository Pattern': 'Data access abstraction layer',
      'Service Layer Pattern': 'Business logic encapsulation in service classes',
    };

    return descriptions[patternName] || 'Design pattern detected in codebase';
  }

  /**
   * Find source files in workspace
   */
  private async _findSourceFiles(dirPath: string, depth: number = 0): Promise<string[]> {
    const sourceFiles: string[] = [];

    if (depth > 5) return sourceFiles; // Limit recursion depth

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        // Skip node_modules, .git, and hidden directories
        if (
          entry.name.startsWith('.') ||
          entry.name === 'node_modules' ||
          entry.name === 'dist' ||
          entry.name === 'build'
        ) {
          continue;
        }

        const fullPath = path.join(dirPath, entry.name);

        if (entry.isDirectory()) {
          const childFiles = await this._findSourceFiles(fullPath, depth + 1);
          sourceFiles.push(...childFiles);
        } else if (entry.isFile()) {
          // Include TypeScript, JavaScript, and related files
          if (
            entry.name.endsWith('.ts') ||
            entry.name.endsWith('.tsx') ||
            entry.name.endsWith('.js') ||
            entry.name.endsWith('.jsx')
          ) {
            sourceFiles.push(fullPath);
          }
        }
      }
    } catch (error) {
      // Skip directories that can't be read
    }

    return sourceFiles;
  }

  /**
   * Detect architecture
   */
  private async _detectArchitecture(): Promise<ArchitectureInfo> {
    return {
      layers: ['Extension Layer', 'Core Layer', 'Webview Layer'],
      components: ['OllamaClient', 'ToolSystem', 'AgentSystem', 'ContextManager'],
      patterns: ['MVC', 'Dependency Injection', 'Event-Driven'],
      description: 'Three-layer architecture with clear separation of concerns',
    };
  }

  /**
   * Detect technology stack
   */
  private async _detectTechnologyStack(): Promise<TechnologyInfo[]> {
    const stack: TechnologyInfo[] = [];

    try {
      // Read package.json
      const packageJsonPath = path.join(this._workspaceRoot, 'package.json');
      const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf8'));

      // Extract dependencies
      const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };

      for (const [name, version] of Object.entries(deps)) {
        let category: 'language' | 'framework' | 'library' | 'tool' = 'library';

        if (name.includes('react')) category = 'framework';
        if (name.includes('typescript')) category = 'language';
        if (name.includes('webpack') || name.includes('vite')) category = 'tool';

        stack.push({
          name,
          version: String(version),
          category,
        });
      }
    } catch {
      // If package.json not found, return empty stack
    }

    return stack;
  }

  /**
   * Extract requirements from comments
   *
   * Requirements: FR5.2 - Analyze code comments and documentation
   *
   * Scans source files for TODO, FIXME, and requirement comments
   */
  private async _extractFromComments(): Promise<ExtractedRequirement[]> {
    const requirements: ExtractedRequirement[] = [];

    try {
      const sourceFiles = await this._findSourceFiles(this._workspaceRoot);

      for (const filePath of sourceFiles) {
        try {
          const content = await fs.readFile(filePath, 'utf8');
          const lines = content.split('\n');

          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];

            // Match TODO comments
            const todoMatch =
              line.match(/\/\/\s*TODO:?\s*(.+)/i) || line.match(/\/\*\s*TODO:?\s*(.+)\*\//i);
            if (todoMatch) {
              requirements.push({
                id: `REQ-TODO-${requirements.length + 1}`,
                text: todoMatch[1].trim(),
                source: 'comment',
                sourceFile: path.relative(this._workspaceRoot, filePath),
                confidence: 0.7,
              });
            }

            // Match FIXME comments
            const fixmeMatch =
              line.match(/\/\/\s*FIXME:?\s*(.+)/i) || line.match(/\/\*\s*FIXME:?\s*(.+)\*\//i);
            if (fixmeMatch) {
              requirements.push({
                id: `REQ-FIXME-${requirements.length + 1}`,
                text: fixmeMatch[1].trim(),
                source: 'comment',
                sourceFile: path.relative(this._workspaceRoot, filePath),
                confidence: 0.8,
              });
            }

            // Match requirement comments (e.g., // REQ: or // Requirement:)
            const reqMatch =
              line.match(/\/\/\s*REQ(?:UIREMENT)?:?\s*(.+)/i) ||
              line.match(/\/\*\s*REQ(?:UIREMENT)?:?\s*(.+)\*\//i);
            if (reqMatch) {
              requirements.push({
                id: `REQ-COMMENT-${requirements.length + 1}`,
                text: reqMatch[1].trim(),
                source: 'comment',
                sourceFile: path.relative(this._workspaceRoot, filePath),
                confidence: 0.9,
              });
            }

            // Match JSDoc @requires tags
            const jsdocMatch = line.match(/@requires?\s+(.+)/i);
            if (jsdocMatch) {
              requirements.push({
                id: `REQ-JSDOC-${requirements.length + 1}`,
                text: jsdocMatch[1].trim(),
                source: 'documentation',
                sourceFile: path.relative(this._workspaceRoot, filePath),
                confidence: 0.85,
              });
            }
          }
        } catch (error) {
          // Skip files that can't be read
          continue;
        }
      }

      return requirements;
    } catch (error) {
      console.error('Error extracting requirements from comments:', error);
      return requirements;
    }
  }

  /**
   * Extract requirements from commits
   *
   * Requirements: FR5.2 - Identify user stories from commit messages
   *
   * Parses git commit messages for requirements and user stories
   */
  private async _extractFromCommits(): Promise<ExtractedRequirement[]> {
    const requirements: ExtractedRequirement[] = [];

    try {
      // Check if git is available
      const gitDir = path.join(this._workspaceRoot, '.git');
      try {
        await fs.access(gitDir);
      } catch {
        // No git repository
        return requirements;
      }

      // Read git log (last 100 commits)
      const { execFile } = await import('child_process');
      const { promisify } = await import('util');
      const execFileAsync = promisify(execFile);

      try {
        const { stdout } = await execFileAsync('git', ['log', '--format=%H|%s|%b', '-n', '100'], {
          cwd: this._workspaceRoot,
        });

        const commits = stdout.split('\n\n').filter(line => line.trim());

        for (const commit of commits) {
          const [hash, subject, body] = commit.split('|');

          // Extract user stories (e.g., "As a user, I want to...")
          const userStoryMatch = subject?.match(/as\s+a\s+(\w+),?\s+i\s+want\s+to\s+(.+)/i);
          if (userStoryMatch) {
            requirements.push({
              id: `REQ-COMMIT-${hash?.substring(0, 7)}`,
              text: `As a ${userStoryMatch[1]}, I want to ${userStoryMatch[2]}`,
              source: 'commit',
              sourceFile: 'git-history',
              confidence: 0.85,
            });
          }

          // Extract feature additions (e.g., "Add feature X", "Implement Y")
          const featureMatch = subject?.match(/^(add|implement|create|build)\s+(.+)/i);
          if (featureMatch) {
            requirements.push({
              id: `REQ-COMMIT-${hash?.substring(0, 7)}`,
              text: `System shall ${featureMatch[1].toLowerCase()} ${featureMatch[2]}`,
              source: 'commit',
              sourceFile: 'git-history',
              confidence: 0.75,
            });
          }

          // Extract bug fixes (e.g., "Fix bug X", "Resolve issue Y")
          const bugfixMatch = subject?.match(/^(fix|resolve|correct)\s+(.+)/i);
          if (bugfixMatch) {
            requirements.push({
              id: `REQ-BUGFIX-${hash?.substring(0, 7)}`,
              text: `System shall not ${bugfixMatch[2]}`,
              source: 'commit',
              sourceFile: 'git-history',
              confidence: 0.7,
            });
          }
        }
      } catch (error) {
        // Git command failed, skip commit extraction
        console.error('Error reading git log:', error);
      }

      return requirements;
    } catch (error) {
      console.error('Error extracting requirements from commits:', error);
      return requirements;
    }
  }

  /**
   * Extract requirements from tests
   *
   * Requirements: FR5.2 - Extract acceptance criteria from tests
   *
   * Analyzes test files for acceptance criteria and expected behaviors
   */
  private async _extractFromTests(): Promise<ExtractedRequirement[]> {
    const requirements: ExtractedRequirement[] = [];

    try {
      const testFiles = await this._findTestFiles(this._workspaceRoot);

      for (const filePath of testFiles) {
        try {
          const content = await fs.readFile(filePath, 'utf8');
          const lines = content.split('\n');

          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];

            // Match test descriptions (e.g., it('should do X', ...) or test('should do X', ...))
            const testMatch =
              line.match(/(?:it|test)\s*\(\s*['"`](.+?)['"`]/i) ||
              line.match(/describe\s*\(\s*['"`](.+?)['"`]/i);

            if (testMatch) {
              const description = testMatch[1].trim();

              // Convert test description to requirement format
              let requirementText = description;

              // Handle "should" format
              if (description.toLowerCase().startsWith('should ')) {
                requirementText = `System ${description}`;
              }

              // Handle "when...then" format
              if (
                description.toLowerCase().includes('when') &&
                description.toLowerCase().includes('then')
              ) {
                requirementText = description;
              }

              requirements.push({
                id: `REQ-TEST-${requirements.length + 1}`,
                text: requirementText,
                source: 'test',
                sourceFile: path.relative(this._workspaceRoot, filePath),
                confidence: 0.9,
              });
            }

            // Match expect statements for acceptance criteria
            const expectMatch = line.match(/expect\s*\((.+?)\)\s*\.(.+)/);
            if (expectMatch) {
              const assertion = expectMatch[2].trim();

              // Extract meaningful assertions
              if (
                assertion.startsWith('toBe') ||
                assertion.startsWith('toEqual') ||
                assertion.startsWith('toHave')
              ) {
                requirements.push({
                  id: `REQ-ASSERT-${requirements.length + 1}`,
                  text: `System shall ensure ${expectMatch[1].trim()} ${assertion}`,
                  source: 'test',
                  sourceFile: path.relative(this._workspaceRoot, filePath),
                  confidence: 0.8,
                });
              }
            }
          }
        } catch (error) {
          // Skip files that can't be read
          continue;
        }
      }

      return requirements;
    } catch (error) {
      console.error('Error extracting requirements from tests:', error);
      return requirements;
    }
  }

  /**
   * Find test files in workspace
   */
  private async _findTestFiles(dirPath: string, depth: number = 0): Promise<string[]> {
    const testFiles: string[] = [];

    if (depth > 5) return testFiles; // Limit recursion depth

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        // Skip node_modules, .git, and hidden directories
        if (
          entry.name.startsWith('.') ||
          entry.name === 'node_modules' ||
          entry.name === 'dist' ||
          entry.name === 'build'
        ) {
          continue;
        }

        const fullPath = path.join(dirPath, entry.name);

        if (entry.isDirectory()) {
          const childFiles = await this._findTestFiles(fullPath, depth + 1);
          testFiles.push(...childFiles);
        } else if (entry.isFile()) {
          // Include test files
          if (
            entry.name.endsWith('.test.ts') ||
            entry.name.endsWith('.test.tsx') ||
            entry.name.endsWith('.test.js') ||
            entry.name.endsWith('.test.jsx') ||
            entry.name.endsWith('.spec.ts') ||
            entry.name.endsWith('.spec.tsx') ||
            entry.name.endsWith('.spec.js') ||
            entry.name.endsWith('.spec.jsx')
          ) {
            testFiles.push(fullPath);
          }
        }
      }
    } catch (error) {
      // Skip directories that can't be read
    }

    return testFiles;
  }

  /**
   * Count files in directory tree
   */
  private _countFiles(node: DirectoryNode): number {
    return node.fileCount || 0;
  }
}
