import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Test to Campus",
    short_name: "TestToCampus",
    description: "Practice for MDCAT, ECAT, NET, FAST and more: daily challenge, smart revision, mocks and verified test news.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#0B1B33",
    theme_color: "#0F766E",
    categories: ["education"],
    icons: [
      { src: "/images/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/images/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/images/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Daily challenge", url: "/daily" },
      { name: "Smart revision", url: "/revise" },
      { name: "Test dates", url: "/dates" },
    ],
  };
}
