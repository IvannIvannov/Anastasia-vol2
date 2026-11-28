import { createHash } from "node:crypto";

import { createReadStream } from "node:fs";

import {
    readdir,
    mkdtemp,
    rm,
    stat,
} from "node:fs/promises";

import { tmpdir } from "node:os";

import {
    join,
    resolve,
    parse,
} from "node:path";

import { spawn } from "node:child_process";

import { v2 as cloudinary } from "cloudinary";

const categories = [
    "cosmetics",
    "accessories-outfits",
    "procedures",
    "unboxing",
    "food-drinks",
    "restaurants-hotels",
    "other",
];

const input = process.argv[2];

if (!input || !process.env.CLOUDINARY_URL) {
    console.error(
        'Usage: node --env-file=.env.local scripts/upload-reels.mjs "C:\\path\\to\\video-folders"',
    );

    process.exit(1);
}

const root = resolve(input);

const dryRun =
    process.argv.includes("--dry-run");

const accepted = new Set([
    ".mp4",
    ".mov",
    ".m4v",
    ".mkv",
    ".webm",
]);

const slug = (value) =>
    value
        .normalize("NFKD")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase()
        .slice(0, 80) || "video";

const hashFile = async (file) => {
    const hash = createHash("sha256");

    for await (const chunk of createReadStream(file)) {
        hash.update(chunk);
    }

    return hash.digest("hex").slice(0, 12);
};

const run = (command, args) =>
    new Promise((resolveRun, rejectRun) => {
        const child = spawn(command, args, {
            stdio: "inherit",
            windowsHide: true,
        });

        child.on("error", rejectRun);

        child.on("exit", (code) => {
            if (code === 0) {
                resolveRun();
            } else {
                rejectRun(
                    new Error(
                        `${command} exited with ${code}`,
                    ),
                );
            }
        });
    });

let failures = 0;

for (const category of categories) {
    const folder = join(root, category);

    let files;

    try {
        files = await readdir(folder, {
            withFileTypes: true,
        });
    } catch (error) {
        if (error.code === "ENOENT") {
            continue;
        }

        throw error;
    }

    for (const entry of files) {
        if (
            !entry.isFile() ||
            !accepted.has(
                parse(entry.name).ext.toLowerCase(),
            )
        ) {
            continue;
        }

        const source = join(
            folder,
            entry.name,
        );

        const name = parse(entry.name).name;

        const split = name.indexOf(" - ");

        const client =
            split > 0
                ? name.slice(0, split)
                : "";

        const title =
            split > 0
                ? name.slice(split + 3)
                : name;

        const publicId =
            `portfolio-reels/${category}/${slug(title)}-${await hashFile(source)}`;

        if (dryRun) {
            console.log(
                `${category}: ${entry.name} -> ${publicId}`,
            );

            continue;
        }

        let temp;

        try {
            try {
                await cloudinary.api.resource(
                    publicId,
                    {
                        resource_type: "video",
                        type: "upload",
                    },
                );

                console.log(
                    `Already uploaded: ${entry.name}`,
                );

                continue;
            } catch (error) {
                if (
                    (
                        error.http_code ??
                        error.error?.http_code
                    ) !== 404
                ) {
                    throw error;
                }
            }

            temp = await mkdtemp(
                join(
                    tmpdir(),
                    "portfolio-reel-",
                ),
            );

            const output = join(
                temp,
                "web.mp4",
            );

            await run("ffmpeg", [
                "-nostdin",
                "-hide_banner",
                "-y",

                "-i",
                source,

                "-map",
                "0:v:0",

                "-map",
                "0:a:0?",

                "-vf",
                "scale='min(1080,iw)':'min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,fps=30",

                "-c:v",
                "libx264",

                "-preset",
                "slow",

                "-crf",
                "22",

                "-maxrate",
                "2500k",

                "-bufsize",
                "5000k",

                "-pix_fmt",
                "yuv420p",

                "-c:a",
                "aac",

                "-b:a",
                "128k",

                "-ac",
                "2",

                "-map_metadata",
                "-1",

                "-movflags",
                "+faststart",

                output,
            ]);

            const outputStats = await stat(
                output,
            );

            if (
                outputStats.size >= 100_000_000
            ) {
                throw new Error(
                    "Compressed video exceeds 100 MB; lower bitrate or shorten video.",
                );
            }

            const result =
                await cloudinary.uploader.upload(
                    output,
                    {
                        resource_type: "video",

                        public_id: publicId,

                        overwrite: false,

                        tags: [
                            "portfolio-reels",
                            category,
                        ],

                        context: {
                            title,

                            ...(client
                                ? { client }
                                : {}),
                        },
                    },
                );

            console.log(
                `Uploaded: ${result.secure_url}`,
            );
        } catch (error) {
            failures++;

            console.error(
                `Failed: ${entry.name}: ${error.message ??
                error.error?.message ??
                "Unknown error"
                }`,
            );
        } finally {
            if (temp) {
                await rm(temp, {
                    recursive: true,
                    force: true,
                });
            }
        }
    }
}

if (failures) {
    process.exitCode = 1;
}