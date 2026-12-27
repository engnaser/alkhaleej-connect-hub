import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import netlify from "@netlify/vite-plugin-tanstack-start";
import { imagetools } from "vite-imagetools";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/tanstack/vite";

export default defineConfig({
  vite: {
    plugins: [
      {
        // The MCP package reads this optional native module in a try/catch.
        // Cloudflare resolves it at runtime; Node hosts use process.env.
        // Keep the dynamic import external so Rollup does not reject Node builds.
        name: "cloudflare-workers-runtime-external",
        enforce: "pre",
        resolveId(id) {
          if (id === "cloudflare:workers") return { id, external: true };
        },
      },
      netlify(),
      imagetools(),
      mcpPlugin(),
    ],
  },
});
