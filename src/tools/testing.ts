import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

interface TestResult {
  success: boolean;
  output: string;
  duration: number;
}

function runUniAppE2ETests(params: {
  projectPath: string;
  testMatch?: string;
  platform: string;
  timeout: number;
}): TestResult {
  const projectDir = resolve(params.projectPath);
  if (!existsSync(projectDir)) {
    return { success: false, output: `Project path not found: ${projectDir}`, duration: 0 };
  }

  const env: Record<string, string> = {
    ...(process.env as Record<string, string>),
    UNI_PLATFORM: params.platform,
  };

  let cmd = 'npx jest --no-cache -i';
  if (params.testMatch) {
    cmd += ` --testMatch "${params.testMatch}"`;
  }

  const startTime = Date.now();
  try {
    const output = execSync(cmd, {
      cwd: projectDir,
      env,
      timeout: params.timeout,
      encoding: 'utf-8',
      stdio: 'pipe',
    });
    return {
      success: true,
      output,
      duration: Date.now() - startTime,
    };
  } catch (error: unknown) {
    const err = error as { stdout?: string; stderr?: string; message?: string };
    return {
      success: false,
      output: err.stdout || err.stderr || err.message || String(error),
      duration: Date.now() - startTime,
    };
  }
}

export function registerTestingTools(server: McpServer) {
  server.registerTool(
    'mp_runTests',
    {
      description: 'Run UniApp e2e test suite in the specified project',
      inputSchema: {
        projectPath: z.string().describe('Absolute path to the UniApp project'),
        platform: z
          .enum(['mp-weixin', 'h5', 'app-plus'])
          .optional()
          .describe('Target platform (default: mp-weixin)'),
        testMatch: z.string().optional().describe('Glob pattern for test files (e.g., "**/*.test.js")'),
        timeout: z.number().optional().describe('Timeout in ms (default: 120000)'),
      },
    },
    async (args) => {
      const result = runUniAppE2ETests({
        projectPath: args.projectPath,
        platform: args.platform ?? 'mp-weixin',
        testMatch: args.testMatch,
        timeout: args.timeout ?? 120000,
      });

      const status = result.success ? 'PASS' : 'FAIL';
      const summary = `Tests ${status} (${result.duration}ms)\n\n${result.output.slice(0, 5000)}`;

      return {
        content: [{ type: 'text', text: summary }],
        isError: !result.success,
      };
    }
  );

  server.registerTool(
    'mp_testConfig',
    {
      description: 'Show recommended UniApp e2e Jest configuration for the project',
      inputSchema: {},
    },
    async () => {
      const configExample = `// jest.config.js for UniApp mp-weixin e2e testing
module.exports = {
  globalTeardown: '@dcloudio/uni-automator/dist/teardown.js',
  testEnvironment: '@dcloudio/uni-automator/dist/environment.js',
  testEnvironmentOptions: {
    "mp-weixin": {
      port: 9420,
      launch: true,
      teardown: "disconnect",
    }
  },
  testTimeout: 30000,
  reporters: ['default'],
  watchPathIgnorePatterns: ['/node_modules/', '/dist/', '/.git/'],
  moduleFileExtensions: ['js', 'json'],
  rootDir: __dirname,
};

/*
Required dependencies:
  npm install --save-dev @dcloudio/uni-automator jest

Example test file (src/pages/index/index.test.js):
  describe('index page', () => {
    let page;
    beforeAll(async () => {
      page = await program.reLaunch('/pages/index/index');
      await page.waitFor(500);
    });
    it('should display title', async () => {
      const el = await page.$('.title');
      expect(await el.text()).toContain('Hello');
    });
  });
*/`;
      return { content: [{ type: 'text', text: configExample }] };
    }
  );
}
