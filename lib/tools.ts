import type { Metadata } from "next";
import { SITE_NAME } from "./site";

/**
 * Serializable tool catalog; the single source of truth for the homepage
 * grid, sitemap, per-tool metadata, OG images, and JSON-LD. Presentation
 * (icons, category colors) stays in the components that render it.
 */
export interface Tool {
  href: string;
  title: string;
  description: string;
  category: string;
  keywords: string[];
}

export const tools: Tool[] = [
  {
    href: "/env-compare",
    title: ".env Comparator",
    description:
      "Compare environment files across staging and production to identify differences and missing keys",
    category: "Development",
    keywords: [
      "env diff",
      "dotenv compare",
      "environment variables",
      "config diff",
    ],
  },
  {
    href: "/ip-planner",
    title: "NetPlan",
    description:
      "IPv4 & IPv6 network planning with VLSM, collision detection, and boundary validation",
    category: "Network",
    keywords: [
      "VLSM",
      "subnet planner",
      "IP planning",
      "IPv6 planning",
      "network design",
    ],
  },
  {
    href: "/ipcalc",
    title: "IP Calculator",
    description:
      "Comprehensive IPv4 & IPv6 calculator with subnet, supernet operations and CIDR deaggregation",
    category: "Network",
    keywords: [
      "IP calculator",
      "IPv6 calculator",
      "subnet calculator",
      "CIDR",
      "supernet",
      "deaggregation",
    ],
  },
  {
    href: "/random-string",
    title: "Random String Generator",
    description:
      "Generate secure random strings with customizable length and character types",
    category: "Data",
    keywords: ["random string", "password generator", "secure token", "nonce"],
  },
  {
    href: "/invoice",
    title: "Invoice Generator",
    description:
      "Create professional invoices with live PDF preview and multiple template support",
    category: "Productivity",
    keywords: [
      "invoice generator",
      "PDF invoice",
      "billing",
      "invoice template",
      "llms.txt",
      "api",
      "agent",
    ],
  },
  {
    href: "/qr-gen",
    title: "QR Code Generator",
    description:
      "Generate customizable QR codes with error correction and download support",
    category: "Data",
    keywords: [
      "QR code generator",
      "QR code",
      "barcode",
      "download QR",
      "llms.txt",
      "api",
      "agent",
    ],
  },
  {
    href: "/json-schema",
    title: "JSON Schema Visualizer",
    description:
      "Visualize and explore JSON Schema structures with interactive tree view",
    category: "Development",
    keywords: [
      "JSON Schema",
      "schema visualizer",
      "JSON tree",
      "schema explorer",
    ],
  },
  {
    href: "/cron",
    title: "Cron Expression Generator",
    description:
      "Build cron schedules with live plain-English preview and output ready for crontab -e or /etc/cron.d files",
    category: "Development",
    keywords: [
      "cron generator",
      "crontab",
      "cron.d",
      "cron expression",
      "scheduler",
    ],
  },
  {
    href: "/base64",
    title: "Base64 Encoder / Decoder",
    description:
      "Encode text to Base64 or decode it back, with fixed-width or single-line output",
    category: "Data",
    keywords: [
      "base64 encode",
      "base64 decode",
      "base64 converter",
      "text to base64",
      "llms.txt",
      "api",
      "agent",
    ],
  },
  {
    href: "/mermaid-editor",
    title: "Mermaid Editor",
    description:
      "Write Mermaid diagrams with a live preview, pan and zoom, and export to SVG or PNG",
    category: "Development",
    keywords: [
      "mermaid",
      "mermaid editor",
      "diagram editor",
      "flowchart",
      "sequence diagram",
    ],
  },
  {
    href: "/gpx",
    title: "GPX Viewer & Route Planner",
    category: "Lifestyle",
    description:
      "Inspect GPX files, download ready-made route files, plan road routes on a map, and export GPX with elevation. Waypoints from CSV or Google Maps links. All in your browser.",
    keywords: [
      "gpx viewer",
      "gpx download",
      "gpx route library",
      "gpx route planner",
      "create gpx route",
      "gpx builder",
      "gpx editor",
      "convert csv to gpx",
      "google maps to gpx",
      "gpx elevation",
      "waypoints",
      "gps route",
    ],
  },
  {
    href: "/tire-pressure",
    title: "Tire Pressure Calculator",
    description:
      "Recommended front/rear bicycle tire pressure (PSI + bar) from rider weight, bike type, tire width, tubeless setup, and ride style",
    category: "Lifestyle",
    keywords: [
      "tire pressure",
      "bike tire PSI",
      "Berto 15% drop",
      "tubeless pressure",
      "cycling calculator",
    ],
  },
  {
    href: "/bike-fit",
    title: "Bike Fit Check",
    description:
      "Estimate saddle height from a side-view webcam or video clip: knee angle at the bottom of the pedal stroke, measured in your browser",
    category: "Lifestyle",
    keywords: [
      "bike fit",
      "saddle height",
      "knee angle",
      "bike fitting",
      "webcam",
      "pose estimation",
    ],
  },
];

export function getTool(href: string): Tool | undefined {
  return tools.find((t) => t.href === href);
}

export function requireTool(href: string): Tool {
  const tool = getTool(href);
  if (!tool) throw new Error(`Unknown tool: ${href}`);
  return tool;
}
/**
 * Build per-tool page metadata. Route layouts call this so each is two lines.
 * Relative `url`/`canonical` resolve against `metadataBase` from the root layout.
 */
export function buildToolMetadata(href: string): Metadata {
  const tool = getTool(href);
  if (!tool) return {};

  return {
    title: tool.title,
    description: tool.description,
    keywords: tool.keywords,
    alternates: { canonical: href },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: href,
      title: `${tool.title} · ${SITE_NAME}`,
      description: tool.description,
    },
    twitter: {
      card: "summary_large_image",
      title: `${tool.title} · ${SITE_NAME}`,
      description: tool.description,
    },
  };
}
