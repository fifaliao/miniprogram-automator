#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerConnectionTools } from './tools/connection.js';
import { registerNavigationTools } from './tools/navigation.js';
import { registerElementTools } from './tools/element.js';
import { registerDataTools } from './tools/data.js';
import { registerTestingTools } from './tools/testing.js';

const server = new McpServer({
  name: 'miniprogram-automator',
  version: '0.1.0',
});

registerConnectionTools(server);
registerNavigationTools(server);
registerElementTools(server);
registerDataTools(server);
registerTestingTools(server);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
