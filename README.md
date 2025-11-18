# Dynamic MCP Server

An MCP (Model Context Protocol) server with dynamically updateable tool list.

## Features

- **Dynamic Tool Registration**: Add new tools at runtime
- **Dynamic Tool Removal**: Remove tools at runtime
- **Built-in Example Tools**: Comes with several example tools to demonstrate functionality
- **Tool Management Tools**: Special tools to manage the tool list dynamically

## Installation

```bash
npm install
```

## Usage

### Starting the Server

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

### Running as an MCP Server

The server uses stdio transport, so it can be configured in any MCP client. For example, in Claude Desktop's config:

```json
{
  "mcpServers": {
    "dynamic-mcp": {
      "command": "node",
      "args": ["/path/to/mcptest/index.js"]
    }
  }
}
```

## Default Tools

The server comes with these default tools:

### 1. `echo`
Echoes back the provided message.
- **Parameters**:
  - `message` (string, required): The message to echo

### 2. `add`
Adds two numbers together.
- **Parameters**:
  - `a` (number, required): First number
  - `b` (number, required): Second number

### 3. `timestamp`
Returns the current timestamp.
- **Parameters**: None

### 4. `register_tool`
Dynamically register a new simple tool.
- **Parameters**:
  - `name` (string, required): Name of the new tool
  - `description` (string, required): Description of what the tool does
  - `response` (string, required): Static response the tool will return

**Example**:
```javascript
// This will add a new tool called "hello_world"
register_tool({
  name: "hello_world",
  description: "Says hello to the world",
  response: "Hello, World!"
})
```

### 5. `unregister_tool`
Dynamically remove a tool.
- **Parameters**:
  - `name` (string, required): Name of the tool to remove

**Example**:
```javascript
unregister_tool({ name: "hello_world" })
```

Note: The tool management tools (`register_tool` and `unregister_tool`) cannot be removed.

## Architecture

### DynamicMCPServer Class

The server is built around the `DynamicMCPServer` class which:

1. **Maintains Tool Registry**: Uses a `Map` to store tool schemas and handlers
2. **Handles MCP Protocol**: Implements the MCP server protocol for tool listing and execution
3. **Supports Dynamic Updates**: Provides `addTool()` and `removeTool()` methods

### Key Methods

- `addTool(name, schema, handler)`: Register a new tool with its schema and handler function
- `removeTool(name)`: Remove a tool by name
- `listTools()`: Get all currently registered tools
- `setupHandlers()`: Configure MCP request handlers
- `initializeDefaultTools()`: Set up the initial tool set

## Extending the Server

### Adding a New Tool

You can add new tools by modifying the `initializeDefaultTools()` method or by using the `register_tool` tool at runtime.

**Example - Adding a tool in code**:

```javascript
this.addTool(
  "multiply",
  {
    name: "multiply",
    description: "Multiplies two numbers",
    inputSchema: {
      type: "object",
      properties: {
        a: { type: "number", description: "First number" },
        b: { type: "number", description: "Second number" },
      },
      required: ["a", "b"],
    },
  },
  async (args) => {
    return `${args.a} × ${args.b} = ${args.a * args.b}`;
  }
);
```

### Dynamic Tool Management

The real power of this server is the ability to add/remove tools at runtime:

1. **Via MCP calls**: Use the `register_tool` and `unregister_tool` tools
2. **Via code**: Call `mcpServer.addTool()` or `mcpServer.removeTool()` directly
3. **Via external triggers**: Add your own API or event handlers to modify tools

## How It Works

1. The server maintains two internal Maps:
   - `tools`: Stores tool schemas (name, description, input schema)
   - `toolHandlers`: Stores the actual handler functions

2. When a client requests the tool list (`ListTools`):
   - Server returns all currently registered tool schemas

3. When a client calls a tool (`CallTool`):
   - Server looks up the handler function
   - Executes it with the provided arguments
   - Returns the result

4. When adding/removing tools:
   - The Maps are updated immediately
   - Next `ListTools` request will reflect the changes

## Future Enhancements

Potential improvements for production use:

- Tool persistence (save/load tool definitions)
- Authentication and authorization
- Rate limiting per tool
- Tool versioning
- Async tool loading from external sources
- WebSocket transport for real-time tool updates
- Tool usage analytics
- Input validation and sanitization
- Tool dependencies and execution chains

## License

MIT
