import type { VercelRequest, VercelResponse } from "@vercel/node";

import { v2 as cloudinary } from "cloudinary";

const categories = [
  "cosmetics",
  "accessories-outfits",
  "procedures",
  "unboxing",
  "food-drinks",
  "restaurants-hotels",
  "other",
] as const;

type Asset = {
  asset_id?: string;
  public_id: string;
  secure_url: string;
  format: string;
  type: string;
  tags?: string[];
  context?: {
    custom?: Record<string, string>;
  };
  version: number;
  display_name?: string;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");

    return res.status(405).json({
      error: "Method not allowed",
    });
  }

  if (!process.env.CLOUDINARY_URL) {
    return res.status(503).json({
      error: "Video catalog unavailable",
    });
  }

  try {
    const assets: Asset[] = [];

    let cursor: string | undefined;

    do {
      const page = await cloudinary.api.resources_by_tag("portfolio-reels", {
        resource_type: "video",
        tags: true,
        context: true,
        max_results: 100,

        ...(cursor
          ? {
              next_cursor: cursor,
            }
          : {}),
      });

      assets.push(...page.resources);

      cursor = page.next_cursor;
    } while (cursor);

    const reels = assets.flatMap((asset) => {
      const tags = asset.tags ?? [];

      const category = categories.find((value) => tags.includes(value));

      if (
        !category ||
        asset.type !== "upload" ||
        asset.format !== "mp4" ||
        !asset.secure_url
      ) {
        return [];
      }

      const metadata = asset.context?.custom ?? {};

      const name =
        asset.display_name || asset.public_id.split("/").pop() || "Video";

      const isLierac = asset.public_id === "Lierac_X_Anastasia_kb9rhm";

      const title =
        metadata.title ||
        (isLierac
          ? "Glow Fresh"
          : name.replace(/_/g, " ").replace(/-[a-f0-9]{12}$/i, ""));

      return [
        {
          id: asset.asset_id ?? asset.public_id,

          title,

          client: metadata.client || (isLierac ? "Lierac" : undefined),

          category,

          video: asset.secure_url,

          poster: cloudinary.url(asset.public_id, {
            resource_type: "video",
            type: "upload",
            secure: true,
            version: asset.version,
            format: "webp",

            transformation: [
              {
                start_offset: "0",
                width: 540,
                height: 960,
                crop: "fill",
                quality: "auto",
              },
            ],
          }),

          featured: tags.includes("featured"),
        },
      ];
    });

    res.setHeader(
      "Cache-Control",
      "public, max-age=0, s-maxage=120, stale-while-revalidate=60",
    );

    return res.status(200).json({
      reels,
    });
  } catch (error) {
    console.error(
      "Video catalog error",
      error instanceof Error ? error.message : "Unknown error",
    );

    res.setHeader("Cache-Control", "no-store");

    return res.status(502).json({
      error: "Video catalog unavailable",
    });
  }
}
