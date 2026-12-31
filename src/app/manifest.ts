import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Coverplate", short_name: "Coverplate", start_url: "/walk", scope: "/", display: "standalone", background_color: "#e3e8e0", theme_color: "#e3e8e0", icons: [192, 512].flatMap((s) => (["any", "maskable"] as const).map((purpose) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose }))) };
}
