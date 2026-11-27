import { defineConfig } from "vite";

// Library build per the Kiro Crew docs: React and the SDK are provided by the host at runtime.
export default defineConfig({
  build: {
    lib: { entry: "src/App.tsx", formats: ["es"], fileName: () => "index.mjs" },
    rollupOptions: { external: ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "lucide-react", /^@kirocrew\/app-sdk/] },
  },
});
