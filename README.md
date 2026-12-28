# @docjsx/mcp

A local stdio MCP server for [DocJSX](https://docjsx.dev). It bundles the DocJSX client.
Install Node.js with npx and get a key from the [dashboard](https://docjsx.dev/dashboard).

The configurations below work after the first npm release. Replace `YOUR_API_KEY`
locally and keep it out of version control. To use a different API host, set
`DOCJSX_API_URL` in the same `env` object. The default is `https://docjsx.dev`.

## Cursor

Add this to ~/.cursor/mcp.json.

```json
{
  "mcpServers": {
    "docjsx": {
      "command": "npx",
      "args": ["-y", "@docjsx/mcp"],
      "env": { "DOCJSX_API_KEY": "YOUR_API_KEY" }
    }
  }
}
```

## Claude Desktop

Open Settings → Developer → Edit Config and update claude_desktop_config.json. Restart Claude Desktop.

```json
{
  "mcpServers": {
    "docjsx": {
      "command": "npx",
      "args": ["-y", "@docjsx/mcp"],
      "env": { "DOCJSX_API_KEY": "YOUR_API_KEY" }
    }
  }
}
```

## Claude Code

Add this to .mcp.json in your project root and approve the server when prompted.

```json
{
  "mcpServers": {
    "docjsx": {
      "command": "npx",
      "args": ["-y", "@docjsx/mcp"],
      "env": { "DOCJSX_API_KEY": "YOUR_API_KEY" }
    }
  }
}
```

## Tools

- `list_templates` returns descriptions, sample props and usage hints for
  `saas-invoice`, `markdown-report` and `tailwind-receipt`.
- `render_pdf` takes one of `html`, `markdown` or `template`. Only templates accept
  `props`. Optional `format` is `A4` or `Letter` (default). Rendering sends your
  content to the configured API.

Example arguments for `render_pdf` follow.

```json
{
  "template": "markdown-report",
  "props": { "markdown": "# Results\n\nRevenue grew 12%." },
  "format": "A4",
  "outputPath": "/tmp/results.pdf"
}
```

Use a new path in an existing directory on the machine running the server. The tool
returns `savedTo`, `bytes` and `rateLimit` and refuses to overwrite an existing file.
Omit `outputPath` to receive a summary, `pdfBase64`, byte count and rate limits inline.
