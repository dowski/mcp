// Wire-format types: the shapes this server puts on the wire in its
// JSON-RPC responses, and the `_meta` metadata MCP defines for them. Kept
// separate from the server implementation so client code and integration
// tests can type what they read back from the endpoint.

import type { JSONSchema } from "./schema.js";

// ---------------------------------------------------------------------------
// Tool result content

export type ToolAnnotations = {
  title?: string;
  readOnlyHint?: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  openWorldHint?: boolean;
};

export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType: string }
  | { type: "audio"; data: string; mimeType: string }
  | {
      type: "resource_link";
      uri: string;
      name: string;
      description?: string;
      mimeType?: string;
    };

export type CallToolResult = {
  content: ContentBlock[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
  _meta?: McpAppsMeta;
};

// ---------------------------------------------------------------------------
// MCP Apps metadata (SEP-1724 / SEP-1865)

/**
 * `_meta` for tools and UI resources. MCP reserves `_meta` on every object
 * for arbitrary namespaced metadata, so unknown keys pass through (the
 * `Record<string, unknown>` part); the `ui` key is typed where MCP Apps
 * defines it.
 */
export type McpAppsMeta = {
  ui?: {
    /** URI of the UI resource hosts should render for this tool. */
    resourceUri?: string;
    /**
     * Who can access this tool; defaults to `["model", "app"]`.
     *
     * Hosts hide tools whose visibility excludes `"model"` from the agent's
     * tool list, and only let apps call tools that include `"app"`.
     */
    visibility?: Array<"model" | "app">;
    /**
     * Dedicated origin for the view's sandbox.
     *
     * Format and validation are host-dependent (e.g. hash-based or
     * URL-derived subdomains); omitted means the host's default sandbox
     * origin, typically per-conversation.
     */
    domain?: string;
    /** Host chrome preference for the embedded UI. */
    prefersBorder?: boolean;
    /** CSP for the sandboxed iframe that loads the UI. */
    csp?: {
      connectDomains?: string[];
      baseUriDomains?: string[];
      /** Origins for scripts, images, stylesheets, fonts, media. */
      resourceDomains?: string[];
      /** Origins for nested iframes; hosts apply `frame-src 'none'` when omitted. */
      frameDomains?: string[];
    };
    /**
     * Sandbox permissions requested by the UI.
     *
     * Hosts MAY honor these via the iframe `allow` attribute; each key is an
     * empty marker object whose presence requests the permission. Views
     * should feature-detect instead of assuming a permission is granted.
     */
    permissions?: {
      camera?: Record<string, never>;
      microphone?: Record<string, never>;
      geolocation?: Record<string, never>;
      clipboardWrite?: Record<string, never>;
    };
  };
} & Record<string, unknown>;

// ---------------------------------------------------------------------------
// List and read responses

/** A `tools/list` entry. */
export type ListedTool = {
  name: string;
  title?: string;
  description: string;
  inputSchema: JSONSchema;
  outputSchema?: JSONSchema;
  annotations?: ToolAnnotations;
  _meta?: McpAppsMeta;
};

/** A `resources/list` entry. */
export type ListedResource = {
  uri: string;
  name: string;
  description?: string;
  mimeType: string;
  _meta?: McpAppsMeta;
};

/** A `resources/read` content item for a UI resource. */
export type ResourceContent = {
  uri: string;
  mimeType: string;
  text: string;
  _meta?: McpAppsMeta;
};

export type ToolsListResult = { tools: ListedTool[] };
export type ResourcesListResult = { resources: ListedResource[] };
export type ResourcesReadResult = { contents: ResourceContent[] };

/**
 * The result payload for each JSON-RPC method whose response carries the
 * server's protocol data. (`initialize`, `ping`, and `server/discover`
 * return their own shapes.)
 */
export type MethodResults = {
  "tools/list": ToolsListResult;
  "resources/list": ResourcesListResult;
  "resources/read": ResourcesReadResult;
  "tools/call": CallToolResult;
};

// ---------------------------------------------------------------------------
// JSON-RPC envelopes

export type JsonRpcSuccess<T> = {
  jsonrpc: "2.0";
  id: string | number | null;
  result: T;
};

export type JsonRpcFailure = {
  jsonrpc: "2.0";
  id: string | number | null;
  error: { code: number; message: string };
};

export type JsonRpcResponse<T = unknown> = JsonRpcSuccess<T> | JsonRpcFailure;