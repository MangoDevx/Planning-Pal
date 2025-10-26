import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Planning Pal",
    short_name: "PlanningPal",
    description: "Plan upcoming tasks and stay ahead with Planning Pal.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#030816",
    theme_color: "#6366F1",
    icons: [
      {
        src: "/assets/logo.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/assets/logo.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
