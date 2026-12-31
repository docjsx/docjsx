![DocJSX MCP server with a quarterly report](https://raw.githubusercontent.com/docjsx/docjsx/617a5ad04b355ed618f165ad6222ba9e0cb0ae8b/.github/mcp.png)

# @docjsx/mcp

Create a PDF from a conversation in Cursor, Claude Desktop or Claude Code. The server runs locally over stdio and bundles the DocJSX client. **Rendering sends your document to the configured API.**

[Get an API key](https://docjsx.dev/dashboard) · [Template previews](https://github.com/docjsx/docjsx/tree/main/templates) · [Source](https://github.com/docjsx/docjsx/tree/main/packages/mcp)

## Connect your client

Install Bun. Merge the `docjsx` entry below into your client's `mcpServers` object.

| Client | Configuration |
| --- | --- |
| Cursor | Edit `~/.cursor/mcp.json`. |
| Claude Desktop | Open Settings → Developer → Edit Config. Save `claude_desktop_config.json` and restart the app. |
| Claude Code | Use `.mcp.json` in the project root and approve the server when prompted. |

Replace `YOUR_API_KEY` locally. Keep files containing secrets out of version control.
To change the host, add `DOCJSX_API_URL` to `env` (default `https://docjsx.dev`).

```json
{
  "mcpServers": {
    "docjsx": {
      "command": "bunx",
      "args": ["--bun", "@docjsx/mcp"],
      "env": { "DOCJSX_API_KEY": "YOUR_API_KEY" }
    }
  }
}
```

With Node.js 18+, use `"command": "npx"` and `"args": ["-y", "@docjsx/mcp"]`.

## Try a prompt

> List the PDF templates. Use the report template to make an A4 PDF with the heading “Results” and the sentence “Revenue grew 12%.” Save it as results.pdf in my Downloads folder.

## Tool arguments

- `list_templates` returns descriptions, sample props and usage hints for
  `saas-invoice`, `markdown-report` and `tailwind-receipt`.
- `render_pdf` takes one of `html`, `markdown` or `template`. Only templates accept
  `props`. Optional `format` is `A4` or `Letter` (default). Rendering sends your
  content to the configured API.

For example, on macOS or Linux you can save the report in `/tmp` with this `render_pdf` input.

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
