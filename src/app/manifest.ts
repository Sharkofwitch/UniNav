import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UniNav · Universität Paderborn",
    short_name: "UniNav",
    display: "standalone",
    start_url: "/app",
    theme_color: "#005dc6",
    background_color: "#eef1f6",
    icons: [192, 512].map((size) => ({
      src: `/nav-${size}.png`,
      type: "image/png",
      sizes: `${size}x${size}`,
    })),
  };
}
