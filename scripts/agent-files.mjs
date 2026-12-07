import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const siteUrl = "https://malimunas.com";
const site = JSON.parse(readFileSync(resolve(root, "src/data/site.json"), "utf8"));
const projects = JSON.parse(
  readFileSync(resolve(root, "src/data/projects.json"), "utf8"),
);
const traits = JSON.parse(readFileSync(resolve(root, "src/data/traits.json"), "utf8"));

const person = "Ramūnas Mališauskas";
const summary =
  "Ramūnas Mališauskas is a frontend developer and designer in Lithuania. He designs and builds clear, considered interfaces with React, TypeScript, and attention to the small decisions that make a product feel thoughtful.";

const pages = {
  home: {
    path: "/",
    title: `${person} — Frontend Developer`,
    description:
      "Ramūnas Mališauskas — frontend developer in Lithuania building considered interfaces with React and TypeScript.",
    summary:
      "Portfolio homepage with selected work, a short biography, and ways to get in touch.",
  },
  about: {
    path: "/about/",
    title: `About — ${person}`,
    description:
      "About Ramūnas Mališauskas, a frontend developer in Lithuania working in English and Lithuanian.",
    summary:
      "Biography, languages, and the tools and traits behind the work.",
  },
  contact: {
    path: "/contact/",
    title: `Contact — ${person}`,
    description: `Contact ${person} by email, GitHub, or LinkedIn.`,
    summary: "Email, GitHub, and LinkedIn for project enquiries.",
  },
  terms: {
    path: "/terms/",
    title: `Terms — ${person}`,
    description: `Terms of use for the ${person} portfolio at malimunas.com.`,
    summary:
      "Legal terms for using this portfolio, including how its content may be reused.",
  },
};

function absolute(path) {
  return path === "/" ? `${siteUrl}/` : `${siteUrl}${path}`;
}

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function safeHttps(url) {
  return typeof url === "string" && /^https:\/\//i.test(url) ? url : "";
}

function jsonLdScript(data) {
  const json = JSON.stringify(data, null, 2).replaceAll("<", "\\u003c");
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

function projectFacts() {
  return projects.map((project) => ({
    title: project.title,
    kind: project.kind,
    description: project.description,
    stack: project.stack,
    liveUrl: safeHttps(project.liveUrl),
    sourceUrl: safeHttps(project.sourceUrl),
  }));
}

const sameAs = [site.githubUrl, site.linkedinUrl].filter(Boolean);
const facts = {
  name: person,
  url: `${siteUrl}/`,
  email: site.email,
  mailto: `mailto:${site.email}`,
  location: "Lithuania",
  languages: ["English", "Lithuanian"],
  jobTitle: "Frontend developer and designer",
  summary,
  sameAs,
  tools: traits.tools,
  traits: traits.traits,
  pages: Object.fromEntries(
    Object.entries(pages).map(([key, page]) => [
      key,
      {
        url: absolute(page.path),
        title: page.title,
        description: page.description,
        summary: page.summary,
      },
    ]),
  ),
  projects: projectFacts(),
};

const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Organization", "ProfessionalService"],
      "@id": `${siteUrl}/#organization`,
      name: person,
      url: `${siteUrl}/`,
      email: site.email,
      description: summary,
      address: {
        "@type": "PostalAddress",
        addressCountry: "LT",
        addressLocality: "Lithuania",
      },
      sameAs,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "enquiries",
        email: site.email,
        availableLanguage: ["English", "Lithuanian"],
      },
    },
    {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: person,
      jobTitle: "Frontend developer and designer",
      email: `mailto:${site.email}`,
      url: `${siteUrl}/`,
      address: {
        "@type": "PostalAddress",
        addressCountry: "LT",
      },
      knowsLanguage: ["English", "Lithuanian"],
      sameAs,
      worksFor: { "@id": `${siteUrl}/#organization` },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: person,
      url: `${siteUrl}/`,
      description: pages.home.description,
      inLanguage: "en",
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    {
      "@type": "ProfilePage",
      "@id": `${siteUrl}/#webpage`,
      url: `${siteUrl}/`,
      name: pages.home.title,
      description: pages.home.description,
      isPartOf: { "@id": `${siteUrl}/#website` },
      about: { "@id": `${siteUrl}/#person` },
      mainEntity: { "@id": `${siteUrl}/#person` },
    },
    {
      "@type": "AboutPage",
      "@id": `${absolute(pages.about.path)}#webpage`,
      url: absolute(pages.about.path),
      name: pages.about.title,
      description: pages.about.description,
      isPartOf: { "@id": `${siteUrl}/#website` },
      about: { "@id": `${siteUrl}/#person` },
      mainEntity: { "@id": `${siteUrl}/#person` },
    },
    {
      "@type": "ContactPage",
      "@id": `${absolute(pages.contact.path)}#webpage`,
      url: absolute(pages.contact.path),
      name: pages.contact.title,
      description: pages.contact.description,
      isPartOf: { "@id": `${siteUrl}/#website` },
      about: { "@id": `${siteUrl}/#person` },
    },
    {
      "@type": "ItemList",
      "@id": `${siteUrl}/#work`,
      name: "Selected projects",
      itemListElement: facts.projects.map((project, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "CreativeWork",
          name: project.title,
          description: project.description,
          ...(project.liveUrl ? { url: project.liveUrl } : {}),
        },
      })),
    },
  ],
};

const pageStyle = `
    :root { color-scheme: light; --page: #f3f2ec; --ink: #242821; --muted: #666b62; --line: #d9dbd1; --accent: #eed940; }
    body { margin: 0; background: var(--page); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.5; }
    main { width: min(720px, calc(100% - 48px)); margin: 48px auto 72px; }
    nav { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 36px; }
    a { color: inherit; }
    nav a { color: var(--muted); font-size: 12px; font-weight: 700; letter-spacing: 0.06em; text-decoration: none; text-transform: uppercase; }
    h1 { margin: 0 0 16px; font-family: Georgia, Palatino, serif; font-size: clamp(40px, 6vw, 64px); font-weight: 500; letter-spacing: -0.04em; line-height: 0.95; }
    h2 { margin: 32px 0 8px; font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase; }
    p, li { font-size: 16px; }
    .muted { color: var(--muted); }
    ul { padding-left: 18px; }
    .mark { color: #887a0a; }
`;

function nav(current) {
  const items = [
    ["/", "Home"],
    ["/about/", "About"],
    ["/contact/", "Contact"],
    ["/terms/", "Terms"],
  ];
  return `<nav aria-label="Site pages">${items
    .map(([path, label]) =>
      path === current
        ? `<a href="${path}" aria-current="page">${label}</a>`
        : `<a href="${path}">${label}</a>`,
    )
    .join("")}</nav>`;
}

function documentPage({ key, heading, body }) {
  const page = pages[key];
  const data = {
    "@context": "https://schema.org",
    "@graph": graph["@graph"].filter((node) =>
      key === "about"
        ? node["@type"] === "AboutPage" ||
          node["@type"] === "Person" ||
          (Array.isArray(node["@type"]) && node["@type"].includes("Organization"))
        : key === "contact"
          ? node["@type"] === "ContactPage" ||
            node["@type"] === "Person" ||
            (Array.isArray(node["@type"]) && node["@type"].includes("Organization"))
          : node["@type"] === "WebSite" || node["@type"] === "Person",
    ),
  };
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(page.title)}</title>
    <meta name="description" content="${esc(page.description)}" />
    <link rel="canonical" href="${absolute(page.path)}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <style>${pageStyle}</style>
    ${jsonLdScript(data)}
  </head>
  <body>
    <main>
      ${nav(page.path)}
      <h1>${esc(heading)}</h1>
      ${body}
    </main>
  </body>
</html>
`;
}

function projectList(markdown) {
  return facts.projects
    .map((project) => {
      const links = [
        project.liveUrl ? (markdown ? `[Live](${project.liveUrl})` : `<a href="${esc(project.liveUrl)}">Live</a>`) : "",
        project.sourceUrl
          ? markdown
            ? `[Source](${project.sourceUrl})`
            : `<a href="${esc(project.sourceUrl)}">Source</a>`
          : "",
      ].filter(Boolean);
      const extra = links.length ? (markdown ? ` ${links.join(" · ")}` : ` ${links.join(" · ")}`) : "";
      if (markdown) {
        return `- **${project.title}** (${project.kind}): ${project.description}${extra}`;
      }
      return `<li><strong>${esc(project.title)}</strong> <span class="muted">(${esc(project.kind)})</span> — ${esc(project.description)}${extra}</li>`;
    })
    .join(markdown ? "\n" : "\n          ");
}

const homeBody = `
      <div class="agent-static">
        ${nav("/")}
        <p class="muted">Ramūnas Mališauskas · Frontend developer / designer · Lithuania</p>
        <h1>Ramūnas Mališauskas, frontend developer.</h1>
        <p>I design and build clear, considered interfaces with attention to detail, clarity, and the small decisions that make an experience feel just right.</p>
        <h2>Selected projects</h2>
        <ul>
          ${projectList(false)}
        </ul>
        <h2>About</h2>
        <p>I’m a frontend developer based in Lithuania. I enjoy turning ideas into interfaces that feel simple to use, work for more people, and hold together on every screen. I speak English and Lithuanian.</p>
        <p>Tools: ${esc(traits.tools.join(", "))}.</p>
        <p><a href="/about/">Read the about page</a></p>
        <h2>Contact</h2>
        <p>Have an idea, a question, or a frontend challenge? I’d be glad to hear from you.</p>
        <ul>
          <li><a href="mailto:${esc(site.email)}">Email ${esc(site.email)}</a></li>
          <li><a href="${esc(site.githubUrl)}" rel="me">GitHub</a></li>
          <li><a href="${esc(site.linkedinUrl)}" rel="me">LinkedIn</a></li>
        </ul>
        <p><a href="/contact/">Contact page</a> · <a href="/terms/">Terms</a></p>
      </div>`;

const headExtras = `<style>
      .js .agent-static { display: none; }
      .agent-static { width: min(720px, calc(100% - 48px)); margin: 48px auto 72px; color: #242821; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.5; }
      .agent-static nav { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 28px; }
      .agent-static nav a, .agent-static h2 { font-size: 12px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
      .agent-static a { color: inherit; }
      .agent-static h1 { margin: 0 0 16px; font-family: Georgia, Palatino, serif; font-size: clamp(40px, 6vw, 64px); font-weight: 500; letter-spacing: -0.04em; line-height: 0.95; }
      .agent-static h2 { margin: 32px 0 8px; }
      .agent-static .muted { color: #666b62; }
    </style>
    ${jsonLdScript(graph)}`;

function fill(source, name, content) {
  const pattern = new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`);
  if (!pattern.test(source)) throw new Error(`Missing marker ${name} in index.html`);
  return source.replace(
    pattern,
    `<!-- ${name}:start -->\n${content.trim()}\n    <!-- ${name}:end -->`,
  );
}

const indexPath = resolve(root, "index.html");
let indexHtml = readFileSync(indexPath, "utf8");
indexHtml = fill(indexHtml, "agent-head", headExtras);
indexHtml = fill(indexHtml, "agent-content", homeBody.trim());
writeFileSync(indexPath, indexHtml);

function write(relativePath, contents) {
  const target = resolve(root, "public", relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents);
}

write(
  "robots.txt",
  `# As a condition of accessing this website, you agree to abide by the following content signals:
# search: building a search index and providing search results.
# ai-input: using content as input to an AI model, such as answering a question about this site.
# ai-train: training or fine-tuning AI models.
# A signal of yes allows that use. A signal of no does not.

User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`,
);

const lastmod = "2026-12-07";
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.values(pages)
  .map(
    (page) => `  <url>
    <loc>${absolute(page.path)}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`,
  )
  .join("\n")}
</urlset>
`,
);

write(
  "llms.txt",
  `# ${person}

> ${summary}

This site is a personal portfolio. Search indexing is welcome. Using the pages to answer questions about Ramūnas is welcome. Training or fine-tuning AI models on the content is not.

## Pages

- [Home](${absolute(pages.home.path)}): ${pages.home.summary}
- [About](${absolute(pages.about.path)}): ${pages.about.summary}
- [Contact](${absolute(pages.contact.path)}): ${pages.contact.summary}
- [Terms](${absolute(pages.terms.path)}): ${pages.terms.summary}
- [Markdown home](${siteUrl}/index.md): The homepage as Markdown.
- [Facts](${siteUrl}/agent/facts.json): Contact details, pages, and selected work as JSON.

## Contact

- Email: ${site.email}
- GitHub: ${site.githubUrl}
- LinkedIn: ${site.linkedinUrl}

## Agent tools

- [MCP server card](${siteUrl}/.well-known/mcp/server-card.json)
- [MCP endpoint](${siteUrl}/mcp/): read-only tools \`get_contact\`, \`list_work\`, and \`get_page\`.
`,
);

write(
  "index.md",
  `# ${person}, frontend developer

${summary}

I design and build clear, considered interfaces with attention to detail, clarity, and the small decisions that make an experience feel just right.

## Selected projects

${projectList(true)}

## About

I’m a frontend developer based in Lithuania. I enjoy turning ideas into interfaces that feel simple to use, work for more people, and hold together on every screen. I speak English and Lithuanian.

Tools: ${traits.tools.join(", ")}.

[About page](${absolute(pages.about.path)})

## Contact

Have an idea, a question, or a frontend challenge? I’d be glad to hear from you.

- Email: [${site.email}](mailto:${site.email})
- [GitHub](${site.githubUrl})
- [LinkedIn](${site.linkedinUrl})

[Contact page](${absolute(pages.contact.path)}) · [Terms](${absolute(pages.terms.path)})
`,
);

write("agent/facts.json", `${JSON.stringify(facts, null, 2)}\n`);

write(
  ".well-known/mcp/server-card.json",
  `${JSON.stringify(
    {
      $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
      name: "malimunas",
      version: "1.0.0",
      protocolVersion: "2025-06-18",
      description:
        "Read-only portfolio tools for Ramūnas Mališauskas: contact details, selected work, and page summaries.",
      endpoint: `${siteUrl}/mcp/`,
      serverInfo: {
        name: "malimunas",
        title: person,
        version: "1.0.0",
      },
      transport: {
        type: "streamable-http",
        endpoint: `${siteUrl}/mcp/`,
      },
      remote: {
        type: "streamable-http",
        url: `${siteUrl}/mcp/`,
      },
      capabilities: {
        tools: { listChanged: false },
      },
      authentication: { required: false, schemes: [] },
      tools: [
        {
          name: "get_contact",
          description: "Return the public email address and profile links.",
          inputSchema: { type: "object", properties: {} },
        },
        {
          name: "list_work",
          description: "List selected portfolio projects.",
          inputSchema: { type: "object", properties: {} },
        },
        {
          name: "get_page",
          description: "Summarise one public page on this site.",
          inputSchema: {
            type: "object",
            properties: {
              page: {
                type: "string",
                enum: ["home", "about", "contact", "terms"],
                description: "Which page to summarise.",
              },
            },
            required: ["page"],
            additionalProperties: false,
          },
        },
      ],
    },
    null,
    2,
  )}\n`,
);

write(
  "about/index.html",
  documentPage({
    key: "about",
    heading: "About Ramūnas Mališauskas",
    body: `<p>${esc(summary)}</p>
      <p>I’m a frontend developer based in Lithuania. I enjoy turning ideas into interfaces that feel simple to use, work for more people, and hold together on every screen.</p>
      <p>I speak English and Lithuanian.</p>
      <h2>Tools</h2>
      <ul>${traits.tools.map((tool) => `<li>${esc(tool)}</li>`).join("")}</ul>
      <h2>Traits</h2>
      <ul>${traits.traits.map((trait) => `<li>${esc(trait)}</li>`).join("")}</ul>
      <p><a href="/contact/">Get in touch</a> or <a href="/">see selected work</a>.</p>`,
  }),
);

write(
  "contact/index.html",
  documentPage({
    key: "contact",
    heading: "Contact Ramūnas Mališauskas",
    body: `<p>Have an idea, a question, or a frontend challenge? I’d be glad to hear from you.</p>
      <ul>
        <li>Email: <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>
        <li>GitHub: <a href="${esc(site.githubUrl)}" rel="me">${esc(site.githubUrl)}</a></li>
        <li>LinkedIn: <a href="${esc(site.linkedinUrl)}" rel="me">${esc(site.linkedinUrl)}</a></li>
        <li>Based in Lithuania. English and Lithuanian.</li>
      </ul>`,
  }),
);

write(
  "terms/index.html",
  documentPage({
    key: "terms",
    heading: "Terms of use",
    body: `<p>This website is the personal portfolio of ${esc(person)}. The writing, design, and project descriptions are his unless a project page says otherwise.</p>
      <p>You may browse the site, quote a short excerpt, and link to any page. Please credit ${esc(person)} and link back to <a href="${siteUrl}/">malimunas.com</a> when you do.</p>
      <p>Search engines may index these pages. Agents may read them to answer questions about this portfolio. Training or fine-tuning a model on the content is not allowed. The same preference is published in <a href="/robots.txt">robots.txt</a> as <code>Content-Signal: search=yes, ai-input=yes, ai-train=no</code>.</p>
      <p>Project work shown here may belong to clients. Follow the licence on the linked repository or live site before reusing that work.</p>
      <p>The site is provided as a portfolio, without a promise that every external link will keep working. Questions about these terms go to <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>.</p>`,
  }),
);
