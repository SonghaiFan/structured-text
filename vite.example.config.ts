import { defineConfig } from "vite";
import { siteReference } from "./scripts/site-reference.mjs";
export default defineConfig({
  base: "./",
  resolve: { dedupe: ["react", "react-dom"] },
  plugins: [
    siteReference(),
    {
      name: "browser-directives",
      transform(code, id) {
        if (id.endsWith(".tsx"))
          return {
            code: code.replace(/^['"]use client['"];?\s*/, ""),
            map: null,
          };
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        main: "example/index.html",
        playground: "example/playground.html",
        docs: "example/docs.html",
        gallery: "example/gallery.html",
      },
      onwarn(warning, warn) {
        if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning);
      },
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (
              id.includes("/d3-") ||
              id.includes("/d3/") ||
              id.includes("/internmap/") ||
              id.includes("/delaunator/") ||
              id.includes("/robust-predicates/") ||
              id.includes("/quadprog") ||
              id.includes("/javascript-lp-solver")
            )
              return "graph";
            if (
              id.includes("/react-resizable-panels/") ||
              id.includes("/fuse.js/") ||
              id.includes("/@fortawesome/")
            )
              return "interactions";
            return "vendor";
          }
        },
      },
    },
  },
});
