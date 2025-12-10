#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { input, confirm } from '@inquirer/prompts';
import { mkdir, cp, writeFile } from 'fs/promises';
import { join } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const program = new Command();

interface ProjectConfig {
  name: string;
  description: string;
  directory: string;
}

async function initProject(projectName?: string) {
  console.log(chalk.cyan.bold('\n🚀 Welcome to saas-forge\n'));
  console.log(chalk.gray('The AI-powered SaaS builder\n'));

  // Get project details
  const name = projectName || await input({
    message: 'What is your SaaS name?',
    default: 'my-saas',
    validate: (value) => {
      if (!value) return 'Project name is required';
      if (!/^[a-z0-9-]+$/.test(value)) {
        return 'Project name must contain only lowercase letters, numbers, and hyphens';
      }
      return true;
    }
  });

  const description = await input({
    message: 'Briefly describe what your SaaS does:',
    validate: (value) => value ? true : 'Description is required'
  });

  const directory = join(process.cwd(), name);

  const shouldProceed = await confirm({
    message: `Create project in ${chalk.cyan(directory)}?`,
    default: true
  });

  if (!shouldProceed) {
    console.log(chalk.yellow('\n❌ Project creation cancelled\n'));
    process.exit(0);
  }

  const config: ProjectConfig = { name, description, directory };

  await createProjectStructure(config);
  await initializeGit(config);
  await openInVSCode(config);

  console.log(chalk.green.bold('\n✅ Project initialized successfully!\n'));
  console.log(chalk.cyan('Next steps:'));
  console.log(chalk.gray(`  1. cd ${name}`));
  console.log(chalk.gray('  2. Open GitHub Copilot Chat in VSCode'));
  console.log(chalk.gray('  3. Reference: @#file:.github/agents/core/orchestrator.json'));
  console.log(chalk.gray('  4. Tell the orchestrator your SaaS idea\n'));
}

async function createProjectStructure(config: ProjectConfig) {
  const spinner = ora('Creating project structure...').start();

  try {
    // Create main directory
    await mkdir(config.directory, { recursive: true });

    // Create .github structure
    const githubDir = join(config.directory, '.github');
    await mkdir(join(githubDir, 'agents', 'core'), { recursive: true });
    await mkdir(join(githubDir, 'agents', 'templates'), { recursive: true });
    await mkdir(join(githubDir, 'project', 'agents'), { recursive: true });
    await mkdir(join(githubDir, 'workflows'), { recursive: true });

    // Copy agent templates from the installed package
    const templatesDir = join(__dirname, '..', 'templates');
    
    // Copy core agents
    await cp(
      join(templatesDir, 'agents', 'core'),
      join(githubDir, 'agents', 'core'),
      { recursive: true }
    );

    // Copy agent templates
    await cp(
      join(templatesDir, 'agents', 'templates'),
      join(githubDir, 'agents', 'templates'),
      { recursive: true }
    );

    // Copy GitHub workflows
    await cp(
      join(templatesDir, 'workflows'),
      join(githubDir, 'workflows'),
      { recursive: true }
    );

    // Create initial project files
    await writeFile(
      join(githubDir, 'project', 'brief.md'),
      `# Project Brief\n\n**Name**: ${config.name}\n\n**Description**: ${config.description}\n\n**Created**: ${new Date().toISOString()}\n`
    );

    await writeFile(
      join(githubDir, 'project', 'history.json'),
      JSON.stringify({
        project: config.name,
        created: new Date().toISOString(),
        tasks: [],
        currentPhase: 'planning'
      }, null, 2)
    );

    // Create README
    await writeFile(
      join(config.directory, 'README.md'),
      generateReadme(config)
    );

    // Create package.json
    await writeFile(
      join(config.directory, 'package.json'),
      JSON.stringify({
        name: config.name,
        version: '0.1.0',
        description: config.description,
        type: 'module',
        scripts: {
          dev: 'echo "Development scripts will be added by agents"',
          build: 'echo "Build scripts will be added by agents"',
          test: 'echo "Test scripts will be added by agents"'
        },
        keywords: ['saas', 'ai-powered'],
        author: '',
        license: 'MIT'
      }, null, 2)
    );

    // Create .gitignore
    await writeFile(
      join(config.directory, '.gitignore'),
      `node_modules/\ndist/\n.env\n.env.local\n*.log\n.DS_Store\n`
    );

    spinner.succeed(chalk.green('Project structure created'));
  } catch (error) {
    spinner.fail(chalk.red('Failed to create project structure'));
    throw error;
  }
}

async function initializeGit(config: ProjectConfig) {
  const spinner = ora('Initializing git repository...').start();

  try {
    await execAsync('git init', { cwd: config.directory });
    await execAsync('git add .', { cwd: config.directory });
    await execAsync('git commit -m "Initial commit from saas-forge"', { 
      cwd: config.directory 
    });
    await execAsync('git branch -M main', { cwd: config.directory });
    
    spinner.succeed(chalk.green('Git repository initialized'));
  } catch (error) {
    spinner.warn(chalk.yellow('Git initialization skipped (git not available)'));
  }
}

async function openInVSCode(config: ProjectConfig) {
  const spinner = ora('Opening VSCode...').start();

  try {
    await execAsync(`code "${config.directory}"`, { 
      cwd: config.directory 
    });
    spinner.succeed(chalk.green('VSCode opened'));
  } catch (error) {
    spinner.warn(chalk.yellow('Could not open VSCode automatically'));
    console.log(chalk.gray(`\nManually open: code ${config.directory}`));
  }
}

function generateReadme(config: ProjectConfig): string {
  return `# ${config.name}

${config.description}

## 🚀 Built with saas-forge

This project was initialized with [saas-forge](https://github.com/yourusername/saas-forge), an AI-powered SaaS builder.

## 📋 Getting Started

### 1. Brief the Orchestrator

Open GitHub Copilot Chat in VSCode and reference the orchestrator:

\`\`\`
@#file:.github/agents/core/orchestrator.json

${config.description}

[Add more details about features, target users, business model, etc.]
\`\`\`

### 2. Follow the Orchestrator's Guidance

The orchestrator will:
- Analyze your requirements
- Generate specialized agents
- Create a detailed blueprint and roadmap
- Guide you through implementation

### 3. Build with AI Agents

Delegate tasks to specialized agents:
- Frontend Engineer: UI/UX implementation
- Backend Engineer: API & business logic
- Database Engineer: Schema & migrations
- DevOps Engineer: Infrastructure & deployment

## 📁 Project Structure

\`\`\`
.github/
├── agents/
│   ├── core/              # Universal agents
│   ├── templates/         # Agent templates
│   └── project/           # Project-specific generated agents
├── project/
│   ├── brief.md          # Project brief
│   ├── blueprint.md      # System design (generated)
│   ├── roadmap.md        # Implementation plan (generated)
│   └── history.json      # Task history
└── workflows/            # GitHub Actions
\`\`\`

## 🤖 Available Agents

All agents are accessible via GitHub Copilot Chat:

### Core Agents (Always Available)
- \`orchestrator.json\` - Project manager & task delegator
- \`architect.md\` - System designer
- \`code-reviewer.md\` - PR reviewer
- \`qa-engineer.md\` - Testing & quality assurance

### Specialized Agents (Generated as Needed)
- Frontend, Backend, Database, DevOps, Payments, AI, Mobile, etc.

## 🛠️ Tech Stack

The tech stack will be determined by the orchestrator based on your requirements.

Default stack:
- **Frontend**: React 19 + Vite + TypeScript + TanStack
- **Backend**: Elysia + TypeScript
- **Database**: PostgreSQL
- **Auth**: Better-auth
- **Runtime**: Bun
- **Infrastructure**: Docker + Docker Compose

## 📝 Development Workflow

1. **Ask orchestrator for next task**
2. **Orchestrator delegates to specialist agent**
3. **Agent implements feature autonomously**
4. **Agent creates PR via GitHub MCP**
5. **Code reviewer reviews PR**
6. **Auto-merge on approval**
7. **Repeat**

## 🔗 Resources

- [saas-forge Documentation](https://github.com/yourusername/saas-forge)
- [GitHub Copilot Chat](https://docs.github.com/en/copilot/github-copilot-chat)
- [MCP Documentation](https://github.com/github/copilot-mcp)

## 📄 License

MIT
`;
}

// CLI Commands
program
  .name('saas-forge')
  .description('AI-powered SaaS builder')
  .version('1.0.0');

program
  .command('init [project-name]')
  .description('Initialize a new SaaS project')
  .action(initProject);

program.parse();