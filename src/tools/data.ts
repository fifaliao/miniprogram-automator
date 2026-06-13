import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as session from '../session.js';

export function registerDataTools(server: McpServer) {
  server.registerTool(
    'mp_getData',
    {
      description: 'Get current page data object',
      inputSchema: {
        keyPath: z.string().optional().describe('Specific data key path (e.g., "user.name")'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const page = await mp.currentPage();
        if (!page) {
          return { content: [{ type: 'text', text: 'No page is currently open' }] };
        }
        const data = args.keyPath ? await page.data(args.keyPath) : await page.data();
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_setData',
    {
      description: 'Set page data',
      inputSchema: {
        data: z.any().describe('Key-value pairs to set (e.g., {"message": "hello"})'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const page = await mp.currentPage();
        if (!page) {
          return { content: [{ type: 'text', text: 'No page is currently open' }] };
        }
        await page.setData(args.data);
        return { content: [{ type: 'text', text: 'Page data updated.' }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_evaluate',
    {
      description: 'Execute JavaScript code in the mini-program context (AppService)',
      inputSchema: {
        code: z.string().describe('JavaScript code to execute'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const result = await mp.evaluate(args.code);
        const text = result !== undefined ? JSON.stringify(result, null, 2) : 'undefined';
        return { content: [{ type: 'text', text }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Evaluate failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_callWx',
    {
      description: 'Call a WeChat API method (wx.*)',
      inputSchema: {
        method: z.string().describe('WeChat API method name (e.g., "showToast", "getSystemInfo")'),
        args: z.any().optional().describe('Arguments to pass to the method'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const result = await mp.callWxMethod(args.method, args.args);
        const text = result !== undefined ? JSON.stringify(result, null, 2) : 'void';
        return { content: [{ type: 'text', text }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `wx.${args.method} failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_screenshot',
    {
      description: 'Take a screenshot of the current mini-program page',
      inputSchema: {
        fullPage: z.boolean().optional().describe('Capture full page (default: false)'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const screenshot = await mp.screenshot({
          fullPage: args.fullPage ?? false,
        });
        const buf = Buffer.from(screenshot as string);
        return {
          content: [
            {
              type: 'text',
              text: `Screenshot captured (${buf.length} bytes).\nBase64: ${buf.toString('base64')}`,
            },
          ],
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Screenshot failed: ${msg}` }], isError: true };
      }
    }
  );
}
