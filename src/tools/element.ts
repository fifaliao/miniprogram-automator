import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as session from '../session.js';

export function registerElementTools(server: McpServer) {
  server.registerTool(
    'mp_snapshot',
    {
      description: 'Get a snapshot of the current page WXML structure for element inspection',
      inputSchema: {},
    },
    async () => {
      const mp = session.requireSession();
      try {
        const page = await mp.currentPage();
        if (!page) {
          return { content: [{ type: 'text', text: 'No page is currently open' }] };
        }
        const element = await page.$('page');
        const wxml = element ? await element.wxml() : '';
        return {
          content: [
            {
              type: 'text',
              text: wxml
                ? `Current page snapshot (WXML):\n${wxml.substring(0, 10000)}`
                : 'No page element found',
            },
          ],
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Snapshot failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_query',
    {
      description: 'Query a single element by CSS selector and return its properties',
      inputSchema: {
        selector: z.string().describe('CSS selector (class, id, tag, or custom component name)'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const page = await mp.currentPage();
        if (!page) {
          return { content: [{ type: 'text', text: 'No page is currently open' }] };
        }
        const el = await page.$(args.selector);
        if (!el) {
          return { content: [{ type: 'text', text: `Element not found: ${args.selector}` }] };
        }
        const info: Record<string, unknown> = {};
        info.tagName = el.tagName;
        try { info.text = await el.text(); } catch { info.text = null; }
        try { info.value = await el.value(); } catch { info.value = null; }
        try { info.wxml = (await el.wxml()).substring(0, 2000); } catch { info.wxml = null; }
        try { info.size = await el.size(); } catch { info.size = null; }
        try { info.offset = await el.offset(); } catch { info.offset = null; }
        return { content: [{ type: 'text', text: JSON.stringify(info, null, 2) }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Query failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_tap',
    {
      description: 'Tap/click an element matched by CSS selector',
      inputSchema: {
        selector: z.string().describe('CSS selector for the element to tap'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const page = await mp.currentPage();
        if (!page) {
          return { content: [{ type: 'text', text: 'No page is currently open' }], isError: true };
        }
        const el = await page.$(args.selector);
        if (!el) {
          return { content: [{ type: 'text', text: `Element not found: ${args.selector}` }], isError: true };
        }
        await el.tap();
        return { content: [{ type: 'text', text: `Tapped: ${args.selector}` }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Tap failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_input',
    {
      description: 'Input text into an input/textarea element',
      inputSchema: {
        selector: z.string().describe('CSS selector for the input element'),
        value: z.string().describe('Text value to input'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const page = await mp.currentPage();
        if (!page) {
          return { content: [{ type: 'text', text: 'No page is currently open' }], isError: true };
        }
        const el = await page.$(args.selector);
        if (!el) {
          return { content: [{ type: 'text', text: `Element not found: ${args.selector}` }], isError: true };
        }
        await el.input({ value: args.value });
        return { content: [{ type: 'text', text: `Input "${args.value}" into: ${args.selector}` }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Input failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_longpress',
    {
      description: 'Long press an element',
      inputSchema: {
        selector: z.string().describe('CSS selector for the element'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const page = await mp.currentPage();
        if (!page) {
          return { content: [{ type: 'text', text: 'No page is currently open' }], isError: true };
        }
        const el = await page.$(args.selector);
        if (!el) {
          return { content: [{ type: 'text', text: `Element not found: ${args.selector}` }], isError: true };
        }
        await el.longpress();
        return { content: [{ type: 'text', text: `Long pressed: ${args.selector}` }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Longpress failed: ${msg}` }], isError: true };
      }
    }
  );

  server.registerTool(
    'mp_waitFor',
    {
      description: 'Wait for timeout or element to appear',
      inputSchema: {
        selector: z.string().optional().describe('Wait for element to appear'),
        timeout: z.number().optional().describe('Timeout in ms (default: 500)'),
      },
    },
    async (args) => {
      const mp = session.requireSession();
      try {
        const page = await mp.currentPage();
        if (!page) {
          return { content: [{ type: 'text', text: 'No page is currently open' }], isError: true };
        }
        if (args.selector) {
          await page.waitFor(args.selector);
          return { content: [{ type: 'text', text: `Element appeared: ${args.selector}` }] };
        } else {
          await page.waitFor(args.timeout ?? 500);
          return { content: [{ type: 'text', text: `Waited ${args.timeout ?? 500}ms` }] };
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: 'text', text: `Wait failed: ${msg}` }], isError: true };
      }
    }
  );
}
