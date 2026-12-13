import fs from "fs";
import path from "path";

export interface StaticTemplate {
  name: string;
  highResFile: string;
  lowResFile: string | null;
  highResUrl: string;
  lowResUrl: string;
}

/** Lists the static template cards from `public/card-resources`, pairing each with its low-res version. */
export function listStaticTemplates(): StaticTemplate[] {
  const templatesDir = path.join(
    process.cwd(),
    "public",
    "card-resources",
    "templates",
  );
  const lowResDir = path.join(
    process.cwd(),
    "public",
    "card-resources",
    "templates_lowresolution",
  );

  if (!fs.existsSync(templatesDir) || !fs.existsSync(lowResDir)) {
    return [];
  }

  const highResFiles = fs
    .readdirSync(templatesDir)
    .filter((file) => file.toLowerCase().endsWith(".png"));

  const lowResFiles = fs
    .readdirSync(lowResDir)
    .filter((file) => file.toLowerCase().endsWith(".webp"));

  return highResFiles.map((highResFile) => {
    const baseName = path.parse(highResFile).name;
    const lowResFile = lowResFiles.find((f) => path.parse(f).name === baseName);

    return {
      name: baseName,
      highResFile: highResFile,
      lowResFile: lowResFile || null,
      highResUrl: `/card-resources/templates/${highResFile}`,
      lowResUrl: lowResFile
        ? `/card-resources/templates_lowresolution/${lowResFile}`
        : `/card-resources/templates/${highResFile}`,
    };
  });
}
