import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { agentHeaders } from "./agent-headers.ts";
import { projectsApi } from "./projects-api.ts";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), projectsApi(), agentHeaders()],
  base: "./",
});
