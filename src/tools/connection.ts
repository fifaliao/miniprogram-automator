import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as session from '../session.js';

export function registerConnectionTools(server: McpServer) {
  server.registerTool(
    'mp_launch',
    {
      description: 'Launch WeChat DevTools and connect to a mini-program project',
      inputSchema: {
        projectPath: z.string().describe('Absolute path to the mini-program project'),
        cliPath: z.string().optional().describe('Path to WeChat DevTools CLI (auto-detected if omitted)'),
        port: z.number().optional().describe('WebSocket port for automation (default: 9420)'),
        timeout: z.number().optional().describe('Timeout in ms (default: 30000)'),
      },
    },
    async (args) => {
      try {
        await session.launch({
          projectPath: args.projectPath,
          cliPath: args.cliPath,
          port: args.port,
          timeout: args.timeout,
        });
        return { content: [{ type: 'text', text: `Launched and connected to: ${args.projectPath}` }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Launch failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_connect',
    {
      description: 'Connect to an already-running WeChat DevTools automation instance',
      inputSchema: {
        wsEndpoint: z.string().describe('WebSocket endpoint (e.g., ws://127.0.0.1:9420)'),
      },
    },
    async (args) => {
      try {
        await session.connect({ wsEndpoint: args.wsEndpoint });
        return { content: [{ type: 'text', text: `Connected to: ${args.wsEndpoint}` }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Connection failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_close',
    {
      description: 'Close the current mini-program session and DevTools connection',
      inputSchema: {},
    },
    async () => {
      try {
        await session.closeSession();
        return { content: [{ type: 'text', text: 'Session closed.' }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Close failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_status',
    {
      description: 'Get current session connection status',
      inputSchema: {},
    },
    async () => {
      const s = session.getState();
      const status = s.miniProgram
        ? `Connected (mode: ${s.mode}, project: ${s.projectPath ?? 'N/A'}, ws: ${s.wsEndpoint ?? 'N/A'})`
        : 'No active session';
      return { content: [{ type: 'text', text: status }] };
    }
  );
}
