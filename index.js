#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

/**
 * Dynamic MCP Server
 * This server maintains a dynamic list of tools that can be updated at runtime
 */
class DynamicMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: "dynamic-mcp-server",
        version: "1.0.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    // Store tools dynamically
    this.tools = new Map();

    // Store tool handlers
    this.toolHandlers = new Map();

    this.setupHandlers();
    this.initializeDefaultTools();
  }

  /**
   * Add a new tool dynamically
   */
  addTool(name, schema, handler) {
    this.tools.set(name, schema);
    this.toolHandlers.set(name, handler);
    console.error(`[Dynamic MCP] Tool added: ${name}`);
  }

  /**
   * Remove a tool dynamically
   */
  removeTool(name) {
    const removed = this.tools.delete(name);
    this.toolHandlers.delete(name);
    if (removed) {
      console.error(`[Dynamic MCP] Tool removed: ${name}`);
    }
    return removed;
  }

  /**
   * List all currently available tools
   */
  listTools() {
    return Array.from(this.tools.values());
  }

  /**
   * Setup request handlers
   */
  setupHandlers() {
    // Handle tool listing
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: this.listTools(),
    }));

    // Handle tool execution
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      const handler = this.toolHandlers.get(name);
      if (!handler) {
        throw new Error(`Unknown tool: ${name}`);
      }

      try {
        const result = await handler(args || {});
        return {
          content: [
            {
              type: "text",
              text: typeof result === "string" ? result : JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (error) {
        throw new Error(`Tool execution failed: ${error.message}`);
      }
    });
  }

  /**
   * Initialize with some default example tools
   */
  initializeDefaultTools() {
    // Example tool 1: Echo
    this.addTool(
      "echo",
      {
        name: "echo",
        description: "Echoes back the provided message",
        inputSchema: {
          type: "object",
          properties: {
            message: {
              type: "string",
              description: "The message to echo back",
            },
          },
          required: ["message"],
        },
      },
      async (args) => {
        return `Echo: ${args.message}`;
      }
    );

    // Example tool 2: Add numbers
    this.addTool(
      "add",
      {
        name: "add",
        description: "Adds two numbers together",
        inputSchema: {
          type: "object",
          properties: {
            a: {
              type: "number",
              description: "First number",
            },
            b: {
              type: "number",
              description: "Second number",
            },
          },
          required: ["a", "b"],
        },
      },
      async (args) => {
        const result = args.a + args.b;
        return `${args.a} + ${args.b} = ${result}`;
      }
    );

    // Example tool 3: Get current timestamp
    this.addTool(
      "timestamp",
      {
        name: "timestamp",
        description: "Returns the current timestamp",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      async () => {
        return `Current timestamp: ${new Date().toISOString()}`;
      }
    );

    // Special tool: Add a new tool dynamically
    this.addTool(
      "register_tool",
      {
        name: "register_tool",
        description: "Dynamically register a new simple tool (for demonstration)",
        inputSchema: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Name of the new tool",
            },
            description: {
              type: "string",
              description: "Description of what the tool does",
            },
            response: {
              type: "string",
              description: "Static response the tool will return",
            },
          },
          required: ["name", "description", "response"],
        },
      },
      async (args) => {
        this.addTool(
          args.name,
          {
            name: args.name,
            description: args.description,
            inputSchema: {
              type: "object",
              properties: {},
            },
          },
          async () => args.response
        );
        return `Tool '${args.name}' registered successfully! It will return: "${args.response}"`;
      }
    );

    // Special tool: Remove a tool dynamically
    this.addTool(
      "unregister_tool",
      {
        name: "unregister_tool",
        description: "Dynamically remove a tool",
        inputSchema: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Name of the tool to remove",
            },
          },
          required: ["name"],
        },
      },
      async (args) => {
        // Prevent removing the management tools themselves
        if (args.name === "register_tool" || args.name === "unregister_tool") {
          throw new Error("Cannot remove tool management tools");
        }

        const removed = this.removeTool(args.name);
        if (removed) {
          return `Tool '${args.name}' removed successfully`;
        } else {
          throw new Error(`Tool '${args.name}' not found`);
        }
      }
    );

    console.error(`[Dynamic MCP] Initialized with ${this.tools.size} default tools`);
  }

  /**
   * Start the server
   */
  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("[Dynamic MCP] Server started and ready for connections");
  }
}

// Create and start the server
const mcpServer = new DynamicMCPServer();
mcpServer.start().catch((error) => {
  console.error("[Dynamic MCP] Server error:", error);
  process.exit(1);
});
