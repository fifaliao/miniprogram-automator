import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as session from '../session.js';

const NAVIGATE_ACTIONS = ['navigateTo', 'redirectTo', 'reLaunch', 'switchTab', 'navigateBack'] as const;

export function registerNavigationTools(server: McpServer) {
  server.registerTool(
    'mp_navigate',
    {
      description: 'Navigate within the mini-program',
      inputSchema: {
        action: z.enum(NAVIGATE_ACTIONS).describe('Navigation action type'),
        url: z.string().optional().describe('Page path for navigateTo/redirectTo/reLaunch/switchTab'),
        delta: z.number().optional().describe('Pages to go back (for navigateBack)'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        let page: any;
        switch (args.action) {
          case 'navigateTo':
            page = await mp.navigateTo(args.url!);
            break;
          case 'redirectTo':
            page = await mp.redirectTo(args.url!);
            break;
          case 'reLaunch':
            page = await mp.reLaunch(args.url!);
            break;
          case 'switchTab':
            page = await mp.switchTab(args.url!);
            break;
          case 'navigateBack':
            page = await mp.navigateBack({ delta: args.delta ?? 1 });
            break;
        }
        const pageInfo = page ? { path: page.path } : {};
        return { content: [{ type: 'text', text: JSON.stringify({ action: args.action, ...pageInfo }) }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Navigation failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_currentPage',
    {
      description: 'Get current page information (path, query, size, scroll position)',
      inputSchema: {},
    },
    async () => {
      const mp = session.requireSession();
      try {
        const page = await mp.currentPage();
        const pageData: Record<string, unknown> = {
          path: page.path,
          query: page.query,
        };
        try { pageData.size = await page.size(); } catch { /**/ }
        try { pageData.scrollTop = await page.scrollTop(); } catch { /**/ }
        return { content: [{ type: 'text', text: JSON.stringify(pageData, null, 2) }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Failed to get page info: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_getPageStack',
    {
      description: 'Get current page stack',
      inputSchema: {},
    },
    async () => {
      const mp = session.requireSession();
      try {
        const stack = await mp.pageStack();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(stack.map((p: any) => ({ path: p.path, query: p.query })), null, 2),
            },
          ],
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Failed: ${msg}` }], isError: true };
      }
    }
  );
}
