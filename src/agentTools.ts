import projects from "./data/projects.json";
import site from "./data/site.json";

type ToolInput = Record<string, unknown>;

type AgentTool = {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
    additionalProperties?: boolean;
  };
  execute: (input: ToolInput) => Promise<string> | string;
};

interface ModelContext {
  registerTool: (tool: AgentTool) => Promise<unknown>;
}

declare global {
  interface Navigator {
    modelContext?: ModelContext;
  }
  interface Document {
    modelContext?: ModelContext;
  }
}

const pages = ["home", "about", "contact", "terms"] as const;

const tools: AgentTool[] = [
  {
    name: "get_contact",
    description: "Return the public email address and profile links.",
    inputSchema: { type: "object", properties: {} },
    execute: () =>
      JSON.stringify({
        name: "Ramūnas Mališauskas",
        email: site.email,
        mailto: `mailto:${site.email}`,
        github: site.githubUrl,
        linkedin: site.linkedinUrl,
        location: "Lithuania",
      }),
  },
  {
    name: "list_work",
    description: "List selected portfolio projects.",
    inputSchema: { type: "object", properties: {} },
    execute: () =>
      JSON.stringify(
        projects.map((project) => ({
          title: project.title,
          kind: project.kind,
          description: project.description,
          stack: project.stack,
          liveUrl: project.liveUrl,
          sourceUrl: project.sourceUrl,
        })),
      ),
  },
  {
    name: "get_page",
    description: "Summarise one public page on this site.",
    inputSchema: {
      type: "object",
      properties: {
        page: {
          type: "string",
          enum: [...pages],
          description: "Which page to summarise.",
        },
      },
      required: ["page"],
      additionalProperties: false,
    },
    execute: (input) => {
      const page = input.page;
      const summaries = {
        home: "Portfolio homepage with selected work, a short biography, and contact links.",
        about: "Biography of Ramūnas Mališauskas, a frontend developer in Lithuania.",
        contact: `Email ${site.email}, plus GitHub and LinkedIn.`,
        terms: "Terms of use. Search and question-answering are allowed. Model training is not.",
      };
      if (typeof page !== "string" || !(page in summaries)) {
        throw new Error("page must be home, about, contact, or terms.");
      }
      const path = page === "home" ? "/" : `/${page}/`;
      return JSON.stringify({
        page,
        url: `https://malimunas.com${path}`,
        summary: summaries[page as keyof typeof summaries],
      });
    },
  },
];

export function registerAgentTools() {
  const start = () => {
    for (const tool of tools) {
      if (navigator.modelContext) {
        void navigator.modelContext.registerTool(tool).catch(() => undefined);
      }
      if (
        document.modelContext &&
        document.modelContext !== navigator.modelContext
      ) {
        void document.modelContext.registerTool(tool).catch(() => undefined);
      }
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
}
