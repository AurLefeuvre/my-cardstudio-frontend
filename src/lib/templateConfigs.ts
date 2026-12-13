/**
 * Template configuration utilities
 * Loads and manages template configurations from template_configs.json
 */

export interface TemplateZoneConfig {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  baseX?: number;
  baseY?: number;
  offsetX?: number;
  offsetY?: number;
  image_generation_x?: number;
  image_generation_y?: number;
}

export interface TemplateConfig {
  name: string;
  path: string;
  dimensions: {
    width: number;
    height: number;
  };
  zones: {
    imageZone?: TemplateZoneConfig;
    titleZone?: TemplateZoneConfig;
    secondaryTextZone?: TemplateZoneConfig;
    descriptionZone?: TemplateZoneConfig;
  };
  defaultColors: {
    titleColor?: string;
    secondaryTextColor?: string;
    textColor?: string;
  };
  safeTokenZones?: string[];
  description?: string;
  recommended_tokens?: {
    [key: string]: string[];
  };
}

export interface TemplateConfigsMap {
  [key: string]: TemplateConfig;
}

let cachedConfigs: TemplateConfigsMap | null = null;

export async function loadTemplateConfigs(): Promise<TemplateConfigsMap> {
  if (cachedConfigs) {
    return cachedConfigs;
  }

  try {
    const response = await fetch("/card-resources/template_configs.json");
    if (!response.ok) {
      throw new Error(`Failed to load template configs: ${response.status}`);
    }

    cachedConfigs = await response.json();
    return cachedConfigs!;
  } catch (error) {
    console.error("Error loading template configs:", error);
    return {};
  }
}

/**
 * @param templateFilename - The template filename (e.g., "Book 1.png")
 */
export async function getTemplateConfig(
  templateFilename: string,
): Promise<TemplateConfig | null> {
  const configs = await loadTemplateConfigs();

  if (configs[templateFilename]) {
    return configs[templateFilename];
  }

  const nameWithoutExt = templateFilename.replace(/\.[^.]+$/, "");
  if (configs[nameWithoutExt]) {
    return configs[nameWithoutExt];
  }

  const lowerFilename = templateFilename.toLowerCase();
  const lowerNameWithoutExt = nameWithoutExt.toLowerCase();

  for (const [key, config] of Object.entries(configs)) {
    if (
      key.toLowerCase() === lowerFilename ||
      key.toLowerCase() === lowerNameWithoutExt
    ) {
      return config;
    }
  }

  console.warn(`No configuration found for template: ${templateFilename}`);
  return null;
}
