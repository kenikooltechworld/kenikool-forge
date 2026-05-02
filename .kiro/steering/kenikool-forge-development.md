# Kenikool Forge Development Steering Guide

## Project Overview

Kenikool Forge is a VS Code AI coding assistant extension that replicates Kiro's functionality with Kenikool Forge branding, using Ollama cloud models and modern 2026 technology stack.

## Core Development Principles

### 1. User Permission and Decision Making

- **NEVER make decisions without explicit user permission**
- **ALWAYS ask before creating files, implementing features, or making architectural changes**
- **Answer questions thoroughly before rushing to write code**
- **Discuss approaches and get approval before implementation**
- **Seek clarification when requirements are ambiguous**

### 2. Documentation Policy

- **NO unnecessary documentation files**
- **NO README files unless explicitly requested**
- **NO changelog files unless explicitly requested**
- **NO summary markdown files after completing work**
- **Focus on code implementation, not documentation**
- **Only create docs when specifically asked by the user**

### 3. Production-Ready Code Standards (CRITICAL)

- **NO MOCK DATA**: All implementations must use real data, real APIs, and real integrations
- **NO PLACEHOLDERS**: Every function must have complete, functional implementations
- **NO WORKAROUNDS**: Use proper solutions, not temporary fixes or hacks
- **NO DUMMY IMPLEMENTATIONS**: All code must perform actual work, not simulate it
- **PRODUCTION-READY ONLY**: Every line of code must be suitable for production deployment
- **REAL INTEGRATIONS**: Connect to actual services (Ollama, databases, file systems, APIs)
- **REAL TESTS**: All tests must use real data and real integrations, not mocks
- **NO TEST MOCKS**: Tests must verify actual behavior, not mock behavior
- **COMPLETE IMPLEMENTATIONS**: Every feature must be fully implemented and functional
- **ZERO TECHNICAL DEBT**: No shortcuts, no "TODO" comments, no incomplete features

### 4. Object-Oriented Programming (OOP) Requirements

- **Use OOP principles throughout the codebase**
- **Create classes for all major components and systems**
- **Implement proper encapsulation with private/protected members**
- **Use inheritance and composition where appropriate**
- **Follow SOLID principles in class design**
- **Prefer class-based components over functional components when complex state is involved**

## Project Identity & Branding

### Brand Guidelines

- **Primary Brand Name**: "Kenikool Forge" (never abbreviate)
- **Logo Placement**: Prominently display in header/sidebar
- **Brand Colors**: Use consistent color scheme across all interfaces
- **Typography**: Maintain branded font selections and hierarchy
- **Voice & Tone**: Professional, trustworthy, and developer-focused
- **Attribution**: Include "Powered by Kenikool Forge" where appropriate

### Naming Conventions

- **Extension Name**: kenikool-forge
- **Command Prefix**: kenikool-forge.\*
- **Class Names**: PascalCase (e.g., `OllamaClient`, `AgentSystem`)
- **File Names**: kebab-case for components, PascalCase for classes
- **Interface Names**: PascalCase with descriptive names

## Technology Stack Standards

### Core Technologies (2026 Current)

- **React 19**: Use concurrent features and latest patterns
- **TypeScript 7**: Strict mode enabled, no `any` types allowed
- **Vite 6**: Optimized build configuration for webview context
- **TailwindCSS v4**: CSS-first configuration with Oxide engine for 10x faster builds
- **TanStack Query v5**: Intelligent caching and offline support
- **Zustand v5**: Centralized state management with middleware
- **Lucide React**: Consistent iconography with accessibility

### VS Code Extension Requirements

- **Engine Compatibility**: Minimum VS Code 1.74.0
- **Webview Integration**: Proper CSP policies and security
- **Theme Integration**: Automatic theme detection and synchronization
- **Resource Management**: Proper cleanup and memory management

### Ollama Cloud Models

- **qwen3-coder:480b-cloud**: Code-focused tasks
- **gpt-oss:120b-cloud**: General reasoning tasks
- **deepseek-v3.1:671b-cloud**: Advanced analysis tasks
- **Fallback Strategy**: Implement graceful model switching
- **Context Preservation**: Maintain conversation history across switches

### TailwindCSS v4 Standards (2026)

- **CSS-First Configuration**: No JavaScript config files (tailwind.config.js eliminated)
- **@theme Directive**: All customization in CSS using @theme {} blocks
- **VS Code Integration**: CSS variables for seamless theme integration
- **Oxide Engine**: Leverages Rust-based engine for 10x faster builds
- **Tree Shaking**: Only used utilities included in production bundle
- **Utility-First**: Build UI directly in JSX with atomic classes
- **Component Variants**: Use utility classes for component state variations
- **No PostCSS Config**: Vite handles CSS processing automatically
- **Modern Approach**: Eliminates traditional CSS files per component

## Architecture Patterns

### Three-Layer Architecture (Mandatory)

```
Extension Layer (VS Code Integration)
    ↕ IPC Messages
Core Layer (Business Logic)
    ↕ State Updates
Webview Layer (React UI)
```

### Class-Based Architecture

- **Extension Layer Classes**: `ExtensionManager`, `CommandRegistry`, `ConfigurationManager`
- **Core Layer Classes**: `OllamaClient`, `AgentSystem`, `ToolSystem`, `ContextManager`, `HookSystem`
- **Webview Layer Classes**: `ChatInterface`, `VisualFeedbackSystem`, `StateManager`

### Dependency Injection

- **Service Registration**: Use dependency injection container
- **Interface-First**: Define interfaces before implementations
- **Singleton Services**: Core services should be singletons
- **Testable Design**: Enable easy mocking and testing

## Code Quality Standards

### TypeScript Requirements

- **Strict Mode**: Enable all strict TypeScript checks
- **No Any Types**: Explicitly type all variables and functions
- **Interface Definitions**: Comprehensive interfaces for all data structures
- **Generic Types**: Use generics for reusable components
- **Type Guards**: Implement proper type checking and validation

### Class Design Principles

- **Single Responsibility**: Each class has one clear purpose
- **Encapsulation**: Use private/protected members appropriately
- **Inheritance**: Use extends for is-a relationships
- **Composition**: Use composition for has-a relationships
- **Polymorphism**: Implement interfaces for flexible design

### Code Organization

- **File Structure**: Organize by feature, not by file type
- **Import Order**: External libraries, internal modules, relative imports
- **Export Patterns**: Use named exports, avoid default exports
- **Module Boundaries**: Clear separation between layers

### Component Architecture Rules (CRITICAL)

- **File Size Limit**: NEVER exceed 500 lines of code per file
- **Component Decomposition**: Break large components into smaller, focused components
- **Feature-Based Organization**: Each feature must have its own folder structure
- **Reusable UI Components**: Create dedicated folders for reusable UI elements
- **Single Responsibility**: Each component should have one clear purpose
- **Composition Over Inheritance**: Prefer component composition over complex inheritance

### Required Folder Structure

```
src/webview/
├── components/
│   ├── ui/                    # Reusable UI components
│   │   ├── Button/
│   │   │   ├── Button.tsx
│   │   │   ├── Button.types.ts
│   │   │   └── index.ts
│   │   ├── Input/
│   │   │   ├── Input.tsx
│   │   │   ├── Input.types.ts
│   │   │   └── index.ts
│   │   ├── Form/
│   │   └── Modal/
│   ├── features/              # Feature-specific components
│   │   ├── chat/
│   │   │   ├── ChatInterface/
│   │   │   ├── MessageList/
│   │   │   ├── MessageInput/
│   │   │   └── ChatHeader/
│   │   ├── settings/
│   │   ├── models/
│   │   └── activity/
│   └── layout/                # Layout components
│       ├── Header/
│       ├── Sidebar/
│       └── LoadingScreen/
```

### Component Development Rules

- **Atomic Design**: Build components from atoms → molecules → organisms → templates
- **Props Interface**: Every component must have a well-defined props interface
- **Default Props**: Provide sensible defaults for optional props
- **Error Boundaries**: Implement error boundaries for complex components
- **Performance**: Use React.memo, useMemo, useCallback appropriately
- **Accessibility**: Every component must be keyboard navigable and screen reader friendly

### TailwindCSS v4 Development Rules (CRITICAL)

- **Utility-First Approach**: Use Tailwind utilities instead of custom CSS classes
- **Component Variants**: Define variants using utility class combinations
- **Responsive Design**: Use Tailwind's responsive prefixes (sm:, md:, lg:, xl:)
- **Theme Integration**: Use CSS variables for VS Code theme colors
- **No Custom CSS**: Avoid writing custom CSS; use Tailwind utilities and @layer directives
- **Consistent Spacing**: Use Tailwind's spacing scale (p-4, m-2, gap-3, etc.)
- **Color System**: Use defined color palette (kf-primary, vscode-bg, etc.)
- **State Variants**: Use hover:, focus:, disabled: prefixes for interactive states
- **Performance**: Leverage Tailwind's tree-shaking for optimal bundle size

### TailwindCSS Class Organization

```tsx
// Correct: Organized by category
<button
  className="
  inline-flex items-center justify-center  // Layout
  px-3 py-1.5 gap-2                       // Spacing
  bg-kf-primary hover:bg-kf-primary-hover // Colors
  text-white text-sm font-medium          // Typography
  rounded-md                              // Border radius
  transition-colors duration-200          // Animations
  focus:outline-none focus:ring-2         // Focus states
  disabled:opacity-50                     // Disabled states
"
>
  Button Text
</button>
```

### CSS-First Theme Configuration

- **@theme Directive**: Define all custom properties in global.css
- **CSS Variables**: Use var() for VS Code theme integration
- **No JS Config**: Eliminate tailwind.config.js completely
- **Layer Organization**: Use @layer base, @layer utilities for organization
- **Custom Variants**: Use @custom-variant for special states (dark mode)
- **Utility Extensions**: Use @layer utilities for custom utility classes

## UI/UX Development Rules

### UI-First Development Approach

- **Visual Feedback**: Every operation must provide immediate visual indicators
- **Component-First**: Build reusable UI components with comprehensive props
- **Responsive Design**: Support minimum 300px width, adapt to panel sizes
- **Accessibility**: WCAG AA compliance for all interactive elements
- **Performance**: Maintain 60fps animations and smooth interactions

### React Component Patterns

- **Class Components**: Use for complex state management and lifecycle needs
- **Functional Components**: Use for simple, stateless UI components
- **Custom Hooks**: Extract reusable logic into custom hooks
- **Error Boundaries**: Implement proper error handling in components
- **Memo Optimization**: Use React.memo for performance optimization

### Visual Feedback Requirements

- **Tool Calling Indicators**: Show animated indicators for all AI tool usage
- **Processing States**: Display "Working..." and "Thinking..." indicators
- **Progress Tracking**: Show completion percentages and time estimates
- **Error States**: Clear error messages with recovery options
- **Success Feedback**: Confirm successful operations visually

## Performance Guidelines

### Memory Management

- **Memory Limit**: < 100MB during normal operation
- **Resource Cleanup**: Proper disposal of resources and event listeners
- **Garbage Collection**: Avoid memory leaks in long-running operations
- **Efficient Rendering**: Use virtual scrolling for large datasets
- **Lazy Loading**: Load components and data on demand

### Response Time Requirements

- **AI Responses**: Begin streaming within 2 seconds
- **UI Interactions**: Immediate feedback (< 100ms)
- **File Operations**: Complete within 1 second for normal files
- **Search Operations**: Return results within 500ms
- **Model Switching**: Complete within 3 seconds

### Optimization Strategies

- **Code Splitting**: Split bundles for optimal loading
- **Caching**: Intelligent caching with TanStack Query
- **Debouncing**: Debounce user input and file changes
- **Background Processing**: Use web workers for heavy computations
- **Efficient Updates**: Minimize re-renders and DOM updates

## Security & Compliance

### File Operation Security

- **Permission Validation**: Check file permissions before operations
- **Path Sanitization**: Validate and sanitize all file paths
- **Backup Creation**: Create backups before destructive operations
- **Audit Logging**: Log all file system operations
- **Rollback Capability**: Implement operation rollback mechanisms

### Command Execution Safety

- **Sandboxing**: Execute commands in controlled environment
- **Validation**: Validate commands against security policies
- **User Confirmation**: Require confirmation for destructive operations
- **Timeout Limits**: Implement timeouts for long-running commands
- **Output Sanitization**: Sanitize command output for display

### Enterprise Compliance

- **Audit Trails**: Comprehensive logging of all operations
- **Compliance Tracking**: Monitor adherence to organizational standards
- **Data Privacy**: Protect sensitive information in logs and storage
- **Access Control**: Implement proper permission systems
- **Reporting**: Generate compliance reports for management review

## Testing Requirements

### Property-Based Testing

- **Framework**: Use fast-check for TypeScript property-based testing
- **Iterations**: Minimum 100 iterations per property test
- **Coverage**: Test all correctness properties defined in design document
- **Integration**: Integrate with Jest/Vitest testing framework
- **Validation**: Validate universal system behaviors across all inputs

### Unit Testing Patterns

- **Class Testing**: Test all public methods and edge cases
- **Component Testing**: Test React components with React Testing Library
- **Mock Strategies**: Use dependency injection for easy mocking
- **Test Organization**: Group tests by feature and component
- **Coverage Goals**: Maintain high test coverage for critical paths

### Integration Testing

- **End-to-End**: Test complete workflows from UI to backend
- **VS Code Integration**: Test extension lifecycle and API usage
- **Model Integration**: Test Ollama client with real and mock responses
- **Performance Testing**: Validate performance requirements under load
- **Error Scenarios**: Test error handling and recovery mechanisms

## Error Handling Patterns

### Error Classification

- **Recoverable Errors**: Provide retry mechanisms and user guidance
- **Non-Recoverable Errors**: Graceful degradation with clear messaging
- **User Errors**: Helpful validation messages and correction suggestions
- **System Errors**: Detailed logging with user-friendly display
- **Network Errors**: Automatic retry with exponential backoff

### Recovery Strategies

- **Automatic Recovery**: Retry with backoff for transient failures
- **User-Guided Recovery**: Present options for user decision
- **Graceful Degradation**: Maintain functionality with reduced features
- **State Recovery**: Restore previous state after errors
- **Rollback Mechanisms**: Undo operations that fail partway through

## Development Workflow

### Implementation Process

1. **Discuss Approach**: Always discuss implementation strategy first
2. **Get Permission**: Obtain explicit approval before coding
3. **Create Classes**: Design OOP structure with proper interfaces
4. **Implement Features**: Write code following all steering guidelines
5. **Test Thoroughly**: Write and run comprehensive tests
6. **Validate Performance**: Ensure performance requirements are met

### Code Review Checklist

- **OOP Principles**: Proper class design and encapsulation
- **TypeScript Compliance**: Strict typing and interface usage
- **Performance**: Memory usage and response time requirements
- **Security**: Proper validation and permission checking
- **Accessibility**: WCAG compliance and keyboard navigation
- **Brand Consistency**: Kenikool Forge branding and naming

## Communication Guidelines

### User Interaction Patterns

- **Ask Before Acting**: Always seek permission for significant changes
- **Explain Thoroughly**: Provide detailed explanations before implementation
- **Discuss Options**: Present multiple approaches when applicable
- **Seek Clarification**: Ask questions when requirements are unclear
- **Confirm Understanding**: Verify interpretation before proceeding

### Progress Reporting

- **Status Updates**: Provide clear progress indicators during long operations
- **Milestone Reporting**: Report completion of major components
- **Issue Escalation**: Immediately report blocking issues or concerns
- **Success Confirmation**: Confirm successful completion of tasks
- **Next Steps**: Always clarify what comes next after completing work

## Git & Version Control Standards

### Commit Message Conventions

- **Format**: Use conventional commits (type(scope): description)
- **Types**: feat, fix, docs, style, refactor, test, chore
- **Scope**: Component or feature area (e.g., chat, ollama, ui)
- **Description**: Imperative mood, lowercase, no period
- **Examples**: `feat(chat): add streaming message display`, `fix(ollama): handle connection timeout`

### Branch Naming Strategy

- **Feature Branches**: `feature/component-description` (e.g., `feature/chat-streaming`)
- **Bug Fixes**: `bugfix/issue-description` (e.g., `bugfix/model-switching-error`)
- **Hotfixes**: `hotfix/critical-issue` (e.g., `hotfix/memory-leak`)
- **Main Branch**: `main` (production-ready code)
- **Development Branch**: `develop` (integration branch)

### Code Review Requirements

- **Pull Request Template**: Include description, testing notes, breaking changes
- **Review Checklist**: OOP compliance, TypeScript strict mode, performance impact
- **Approval Process**: Require explicit approval before merging
- **Automated Checks**: All tests pass, linting passes, build succeeds
- **Merge Strategy**: Squash and merge for feature branches

## Environment & Configuration Management

### Environment Handling

- **Development**: Local development with hot reload and debugging
- **Testing**: Automated testing environment with mock services
- **Production**: Optimized build for VS Code marketplace
- **Configuration Files**: Use `.env` for local, `settings.json` for VS Code
- **Environment Detection**: Automatic detection and appropriate behavior

### Secrets Management

- **API Keys**: Store in VS Code settings, never in code
- **Tokens**: Use secure storage APIs provided by VS Code
- **Configuration**: Separate public config from sensitive data
- **Validation**: Validate all configuration values at startup
- **Fallbacks**: Provide sensible defaults for optional configuration

### Local Development Setup

- **Prerequisites**: Node.js 18+, VS Code 1.74+, Git
- **Installation**: Clone, npm install, npm run dev
- **Development Server**: Vite dev server with hot reload
- **Extension Testing**: F5 to launch Extension Development Host
- **Debugging**: VS Code debugger configuration for extension and webview

## Dependency Management Rules

### Package Management

- **Lock Files**: Always commit package-lock.json or yarn.lock
- **Version Strategy**: Use exact versions for critical dependencies
- **Security Scanning**: Regular dependency vulnerability checks
- **Bundle Analysis**: Monitor bundle size and optimize regularly
- **Update Strategy**: Regular updates with thorough testing

### Third-Party Libraries

- **Approval Process**: Evaluate licenses, security, maintenance status
- **Bundle Impact**: Consider size and performance impact
- **Alternatives**: Prefer smaller, focused libraries over large frameworks
- **Tree Shaking**: Ensure libraries support tree shaking
- **Compatibility**: Verify VS Code webview compatibility

### Dependency Categories

- **Core Dependencies**: React, TypeScript, Vite (exact versions)
- **UI Dependencies**: Lucide React, TanStack Query, Zustand (compatible ranges)
- **Development Dependencies**: ESLint, Prettier, testing frameworks (latest compatible)
- **VS Code Dependencies**: @types/vscode (match target VS Code version)
- **Build Dependencies**: Vite plugins, TypeScript compiler (latest stable)

## Logging & Debugging Standards

### Structured Logging

- **Log Levels**: ERROR, WARN, INFO, DEBUG, TRACE
- **Format**: JSON structured logs with timestamp, level, message, context
- **Categories**: Extension, Core, Webview, Ollama, Tools, Performance
- **Sensitive Data**: Never log API keys, user content, or personal information
- **Performance**: Use lazy evaluation for expensive log operations

### Debug Information

- **Development Mode**: Verbose logging with stack traces
- **Production Mode**: Essential logs only, no sensitive information
- **Error Context**: Include relevant state and operation context
- **User Actions**: Log user interactions for debugging workflows
- **Performance Metrics**: Log timing information for optimization

### Error Tracking

- **Error Classification**: Categorize errors by type and severity
- **Stack Traces**: Include full stack traces in development
- **User Impact**: Track which errors affect user experience
- **Recovery Actions**: Log successful and failed recovery attempts
- **Aggregation**: Group similar errors to identify patterns

## API Design & Integration Patterns

### Ollama Integration Standards

- **Connection Management**: Persistent connections with heartbeat
- **Request/Response**: Typed interfaces for all API interactions
- **Error Handling**: Comprehensive error classification and recovery
- **Rate Limiting**: Respect API limits with exponential backoff
- **Streaming**: Proper stream handling with cancellation support

### WebSocket Patterns

- **Connection Lifecycle**: Connect, authenticate, maintain, reconnect
- **Message Protocol**: Typed message interfaces with validation
- **Error Recovery**: Automatic reconnection with exponential backoff
- **State Synchronization**: Maintain consistency during connection issues
- **Performance**: Efficient message batching and compression

### API Versioning

- **Version Strategy**: Semantic versioning for internal APIs
- **Backward Compatibility**: Maintain compatibility for at least 2 versions
- **Migration Paths**: Provide clear upgrade paths for breaking changes
- **Documentation**: Comprehensive API documentation with examples
- **Testing**: Automated API contract testing

## State Management Deep Dive

### Zustand Store Organization

- **Store Structure**: Separate stores by domain (ui, chat, models, tools)
- **State Shape**: Normalized state with efficient update patterns
- **Actions**: Pure functions with clear input/output contracts
- **Selectors**: Memoized selectors for performance optimization
- **Middleware**: Persistence, devtools, and logging middleware

### State Synchronization

- **Cross-Store Communication**: Event-based communication between stores
- **Optimistic Updates**: Immediate UI updates with rollback capability
- **Conflict Resolution**: Handle concurrent state modifications
- **State Validation**: Validate state integrity after updates
- **Performance**: Minimize re-renders with efficient subscriptions

### Persistence Strategies

- **Local Storage**: UI preferences and non-sensitive settings
- **VS Code Settings**: Extension configuration and user preferences
- **Session Storage**: Temporary state for current session
- **Memory Only**: Sensitive data that shouldn't persist
- **Selective Persistence**: Choose what to persist based on data sensitivity

## Build & Deployment Rules

### Build Optimization

- **Bundle Analysis**: Regular analysis of bundle size and composition
- **Code Splitting**: Split code by routes and features
- **Asset Optimization**: Compress images, optimize fonts, minify CSS
- **Tree Shaking**: Eliminate dead code and unused dependencies
- **Source Maps**: Generate source maps for debugging in production

### Extension Packaging

- **VSIX Generation**: Automated packaging with proper metadata
- **File Inclusion**: Only include necessary files in package
- **Size Limits**: Keep extension size under reasonable limits
- **Manifest Validation**: Validate package.json against VS Code requirements
- **Icon Requirements**: Proper icon sizes and formats for marketplace

### Deployment Pipeline

- **Automated Testing**: All tests must pass before deployment
- **Quality Gates**: Code coverage, performance benchmarks, security scans
- **Staging Environment**: Test in environment similar to production
- **Release Notes**: Automated generation from commit messages
- **Rollback Strategy**: Ability to quickly rollback problematic releases

## Internationalization (i18n) Preparation

### Text Externalization

- **String Keys**: Descriptive keys in dot notation (e.g., 'chat.message.sending')
- **Default Language**: English as primary language with complete coverage
- **Placeholder Support**: Support for dynamic content in translations
- **Context Information**: Provide context for translators
- **Validation**: Ensure all user-facing text is externalized

### Locale Support

- **Date/Time Formatting**: Use locale-appropriate formatting
- **Number Formatting**: Respect locale-specific number formats
- **Currency Display**: Support for different currency formats
- **Text Direction**: Prepare for RTL language support
- **Cultural Adaptation**: Consider cultural differences in UI patterns

### Translation Management

- **Key Organization**: Organize translation keys by feature/component
- **Fallback Strategy**: Graceful fallback to default language
- **Dynamic Loading**: Load translations on demand for performance
- **Validation Tools**: Automated validation of translation completeness
- **Update Process**: Streamlined process for translation updates

## Accessibility Deep Standards

### Keyboard Navigation

- **Tab Order**: Logical tab order through all interactive elements
- **Focus Management**: Proper focus management in modals and dynamic content
- **Keyboard Shortcuts**: Consistent shortcuts following VS Code patterns
- **Focus Indicators**: Clear visual focus indicators for all elements
- **Skip Links**: Skip navigation for screen reader users

### Screen Reader Support

- **ARIA Labels**: Comprehensive ARIA labels for all interactive elements
- **Live Regions**: Proper announcement of dynamic content changes
- **Semantic HTML**: Use semantic HTML elements where possible
- **Role Attributes**: Appropriate ARIA roles for custom components
- **Description Text**: Detailed descriptions for complex interactions

### Visual Accessibility

- **Color Contrast**: Minimum 4.5:1 contrast ratio for normal text
- **Color Independence**: Don't rely solely on color to convey information
- **Text Scaling**: Support for text scaling up to 200%
- **Motion Preferences**: Respect reduced motion preferences
- **High Contrast**: Support for high contrast themes

## Extension-Specific Patterns

### VS Code API Usage

- **API Compatibility**: Use stable APIs, avoid proposed APIs in production
- **Resource Management**: Proper disposal of VS Code resources
- **Event Handling**: Efficient event listener management
- **Command Registration**: Consistent command naming and organization
- **Provider Patterns**: Implement VS Code providers correctly

### Extension Lifecycle

- **Activation**: Lazy activation based on activation events
- **Deactivation**: Proper cleanup of all resources and listeners
- **Update Handling**: Graceful handling of extension updates
- **Migration**: Data migration between extension versions
- **Error Recovery**: Recovery from extension crashes or errors

### Webview Communication

- **Message Protocol**: Type-safe message passing between extension and webview
- **Security**: Proper CSP policies and input validation
- **Performance**: Efficient message batching and throttling
- **State Sync**: Keep extension and webview state synchronized
- **Error Handling**: Robust error handling across the communication boundary

### Marketplace Compliance

- **Content Guidelines**: Follow VS Code marketplace content guidelines
- **Privacy Policy**: Clear privacy policy for data collection
- **License Compliance**: Proper licensing for all dependencies
- **Quality Standards**: Meet VS Code quality and performance standards
- **Update Frequency**: Regular updates with bug fixes and improvements

---

**Remember**: This comprehensive steering file guides ALL AI interactions during Kenikool Forge development. Every decision, implementation, and code pattern must align with these guidelines to ensure consistency, quality, and user satisfaction.
