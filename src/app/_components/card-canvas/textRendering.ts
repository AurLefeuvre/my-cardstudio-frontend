import type { WordFormatting } from "@/types/card";

// Icon definitions from legacy system (main.js line 29-37)
const ICONS: Record<string, [string, string]> = {
  "@": ["Debt", "white"],
  "^": ["Potion", "white"],
  "%": ["VP", "white"],
  "#": ["VP-Token", "white"],
  $: ["Coin", "black"],
  "*": ["Sun", "black"],
  "§": ["Custom Icon", "white"],
};

// Icon patterns from legacy system (main.js line 121-123)
const iconList =
  "[" +
  Object.keys(ICONS)
    .join("")
    .replace(/[\[\]\\]/g, "\\$&") +
  "]";
const iconWithNumbersPattern = new RegExp(
  "[-+]?(" + iconList + ")([\\d\\?]*[-+\\*]?)",
  "g",
);
const iconWithNumbersPatternSingle = new RegExp(
  "^([-+]?\\d+)?" + "[-+]?(" + iconList + ")([\\d\\?]*[-+\\*]?)" + "(\\S*)$",
);

// Boldable keywords system from legacy (main.js line 62-82, 112-113)
const boldableKeywords = [
  // English
  "card",
  "buy",
  "action",
  "coffer",
  "villager",
  // German translations
  "aktion",
  "aktionen",
  "karte",
  "karten",
  "kauf",
  "käufe",
  "dorfbewohner",
  "münze",
  "münzen",
  // French translations
  "carte",
  "cartes",
  "achat",
  "achats",
  "action",
  "actions",
  "coffre",
  "coffres",
  "villageois",
  "pioche",
  "piocher",
  "pièce",
  "pièces",
  "victoire",
  "trésor",
  "malédiction",
  "défausse",
  "défausser",
];

const specialBoldableKeywords = [
  "favor",
  "gefallen",
  // French special keywords
  "faveur",
  "faveurs",
];

// Build regex patterns like in original (line 112-113)
const boldLinePatternWords = new RegExp(
  "(?:([-+]\\d+)\\s+|(\\+))(" + boldableKeywords.join("|") + "s?)",
  "ig",
);
const boldLinePatternWordsSpecial = new RegExp(
  "(?:([-+]\\d+)\\s+|(?:(\\d+)\\s+)|(\\+)|)(" +
    specialBoldableKeywords.join("|") +
    "s?)",
  "ig",
);

const widthCalculationCache = new Map<string, number>();

function getWidthOfLineWithIconsReplacedWithSpaces(
  ctx: CanvasRenderingContext2D,
  line: string,
): number {
  const cacheKey = `${line}-${ctx.font}`;
  const cached = widthCalculationCache.get(cacheKey);
  if (cached !== undefined) return cached;

  // With metadata-based formatting, text no longer has inline formatting tags - just measure it.
  const width = ctx.measureText(line).width;
  if (widthCalculationCache.size > 1000) {
    const firstKey = widthCalculationCache.keys().next().value;
    if (firstKey) widthCalculationCache.delete(firstKey);
  }
  widthCalculationCache.set(cacheKey, width);
  return width;
}

const textPreprocessCache = new Map<string, string>();

// Simple split by spaces and newlines (no longer needs to handle inline formatting blocks)
function smartSplit(text: string): string[] {
  const words: string[] = [];
  let currentWord = "";
  let i = 0;

  while (i < text.length) {
    const char = text[i];

    if (char === "\n") {
      if (currentWord) {
        words.push(currentWord);
        currentWord = "";
      }
      words.push("\n");
      i++;
      continue;
    }

    if (char === " " || char === "\xa0" || char === " ") {
      if (currentWord) {
        words.push(currentWord);
        currentWord = "";
      }
      i++;
      continue;
    }

    currentWord += char;
    i++;
  }

  if (currentWord) words.push(currentWord);
  return words;
}

export function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string | null | undefined,
  xCenter: number,
  yCenter: number,
  maxWidth: number,
  maxHeight: number,
  baseFontPx: number,
  fontFamily = "serif",
  scale: number = 1,
  formattingMetadata?: WordFormatting[],
) {
  if (!text || typeof text !== "string") return;

  // With metadata-based formatting, text no longer has inline formatting tags.
  // Just preprocess for bold keywords and newlines.
  let processedText = textPreprocessCache.get(text);
  if (!processedText) {
    processedText = text
      .replace(/ *\n */g, " \n ")
      .replace(boldLinePatternWords, "$1\xa0$2$3")
      .replace(boldLinePatternWordsSpecial, "$1$2\xa0$3$4");

    if (textPreprocessCache.size > 100) {
      const firstKey = textPreprocessCache.keys().next().value;
      if (firstKey) textPreprocessCache.delete(firstKey);
    }
    textPreprocessCache.set(text, processedText);
  }

  const words = smartSplit(processedText);

  let lines: string[] = [];
  let widthsPerLine: number[] = [];
  let heightsPerLine: number[] = [];
  let overallHeight = 0;
  let size = baseFontPx + 2;

  do {
    lines = [];
    widthsPerLine = [];
    heightsPerLine = [];
    overallHeight = 0;
    size -= 2;

    ctx.font = `${size}pt ${fontFamily}`;
    const widthOfSpace = ctx.measureText(" ").width;
    let line = "";
    let progressiveWidth = 0;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      let heightToAdd = 0;

      if (word === "\n") {
        lines.push(line);
        if (line === "")
          heightToAdd = size * 0.5; // Empty line
        else if (line === "-")
          heightToAdd = size * 0.75; // Horizontal bar
        else heightToAdd = size * 1.433; // Regular line
        line = "";
        widthsPerLine.push(progressiveWidth);
        progressiveWidth = 0;
      } else {
        const spaceAndWord = line.length ? ` ${word}` : word;
        const candidateWidth = getWidthOfLineWithIconsReplacedWithSpaces(
          ctx,
          line + spaceAndWord,
        );

        if (candidateWidth > maxWidth && line.length > 0) {
          lines.push(line + " ");
          line = word;
          heightToAdd = size * 1.433;
          widthsPerLine.push(progressiveWidth);
          progressiveWidth = getWidthOfLineWithIconsReplacedWithSpaces(
            ctx,
            word,
          );
        } else {
          if (line.length) {
            line += " ";
            progressiveWidth += widthOfSpace;
          }
          line += word;
          progressiveWidth += getWidthOfLineWithIconsReplacedWithSpaces(
            ctx,
            word,
          );
          continue;
        }
      }
      overallHeight += heightToAdd;
      heightsPerLine.push(heightToAdd);
    }

    if (line.length > 0) {
      lines.push(line);
      widthsPerLine.push(progressiveWidth);
      heightsPerLine.push(size * 1.433);
      overallHeight += size * 1.433;
    }
  } while (overallHeight > maxHeight && size > 16 * scale);

  const startY = yCenter - (overallHeight - size * 1.433) / 2;
  let y = startY;
  let wordOffset = 0; // Track total words processed in previous lines

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line === "-") {
      ctx.fillRect(
        xCenter / 2,
        y - size * 0.375 - size * 0.05,
        xCenter,
        size * 0.1,
      );
    } else if (line.length > 0) {
      const x = xCenter - widthsPerLine[i] / 2;
      drawTextWithBoldAndIcons(
        ctx,
        line,
        x,
        y,
        size,
        fontFamily,
        formattingMetadata,
        wordOffset,
      );

      const lineWords = line.split(/\s+/).filter((w) => w);
      wordOffset += lineWords.length;
    }
    y += heightsPerLine[i];
  }
}

function drawTextWithBoldAndIcons(
  ctx: CanvasRenderingContext2D,
  text: string | null | undefined,
  x: number,
  y: number,
  fontSize: number,
  fontFamily: string,
  formattingMetadata?: WordFormatting[],
  wordOffset: number = 0,
) {
  if (!text || typeof text !== "string") return;

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const segments = parseFormattedTextWithMetadata(
    text,
    formattingMetadata,
    wordOffset,
  );
  let currentX = x;
  const defaultColor = ctx.fillStyle as string;

  for (const segment of segments) {
    if (!segment.text || segment.text.length === 0) continue;

    if (segment.text.trim().length === 0) {
      ctx.font = `${fontSize}pt ${fontFamily}`;
      currentX += ctx.measureText(segment.text).width;
      continue;
    }

    // If segment has no spaces, draw it as one piece (faster and preserves continuity)
    if (
      !segment.text.includes(" ") &&
      !iconWithNumbersPattern.test(segment.text)
    ) {
      ctx.save();
      ctx.fillStyle = segment.color || defaultColor;
      const style = segment.italic ? "italic" : "normal";
      const weight = segment.bold ? "bold" : "normal";
      ctx.font = `${style} ${weight} ${fontSize}pt ${fontFamily}`;
      ctx.fillText(segment.text, currentX, y);
      currentX += ctx.measureText(segment.text).width;
      ctx.restore();
      continue;
    }

    const words = segment.text.split(" ");

    for (let i = 0; i < words.length; i++) {
      let word = words[i];

      if (!word || word.length === 0) {
        if (i < words.length - 1) {
          ctx.font = `${fontSize}pt ${fontFamily}`;
          currentX += ctx.measureText(" ").width;
        }
        continue;
      }

      ctx.save();
      ctx.fillStyle = segment.color || defaultColor;

      if (word.charAt(0) === "\xa0") word = word.substring(1);

      const shouldBeBold =
        segment.bold ||
        !!word.match(boldLinePatternWords) ||
        !!word.match(boldLinePatternWordsSpecial);
      const shouldBeItalic = segment.italic || false;
      const hasIcons = iconWithNumbersPattern.test(word);

      if (hasIcons) {
        drawDescriptionIcon(
          ctx,
          word,
          currentX,
          y,
          fontSize / 16,
          fontFamily,
          fontSize,
        );
        ctx.font = `${fontSize}pt ${fontFamily}`;
        currentX += ctx.measureText("   ").width;
      } else {
        const style = shouldBeItalic ? "italic" : "normal";
        const weight = shouldBeBold ? "bold" : "normal";

        if (shouldBeBold || shouldBeItalic) {
          ctx.font = `${style} ${weight} ${fontSize}pt ${fontFamily}`;
          let lastChar = word.substr(word.length - 1);
          if ([",", ";", ".", "?", "!", ":"].includes(lastChar)) {
            word = word.slice(0, -1);
          } else {
            lastChar = "";
          }
          ctx.fillText(word, currentX, y);
          currentX += ctx.measureText(word).width;
          if (lastChar !== "") {
            ctx.font = `${fontSize}pt ${fontFamily}`;
            ctx.fillText(lastChar, currentX, y);
            currentX += ctx.measureText(lastChar).width;
          }
        } else {
          ctx.font = `${fontSize}pt ${fontFamily}`;
          ctx.fillText(word, currentX, y);
          currentX += ctx.measureText(word).width;
        }
      }

      if (i < words.length - 1) {
        ctx.font = `${fontSize}pt ${fontFamily}`;
        currentX += ctx.measureText(" ").width;
      }

      ctx.restore();
    }
  }
}

export function parseFormattedTextWithMetadata(
  text: string,
  formattingMetadata?: WordFormatting[],
  wordOffset: number = 0,
): Array<{ text: string; bold: boolean; italic?: boolean; color?: string }> {
  if (!text || typeof text !== "string") {
    return [{ text: "", bold: false, italic: false }];
  }

  if (!formattingMetadata || formattingMetadata.length === 0) {
    return [{ text, bold: false, italic: false }];
  }

  const segments: Array<{
    text: string;
    bold: boolean;
    italic?: boolean;
    color?: string;
  }> = [];
  const words = text.split(/\s+/).filter((w) => w);

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const globalIndex = i + wordOffset;

    // STRICT MATCH: both index AND text must match to prevent pattern bugs.
    const formatting = formattingMetadata.find(
      (f) => f.wordIndex === globalIndex && f.text === word,
    );

    if (
      formatting &&
      formatting.wordIndex === globalIndex &&
      formatting.text === word
    ) {
      segments.push({
        text: word,
        bold: formatting.bold || false,
        italic: formatting.italic || false,
        color: formatting.color,
      });
    } else {
      segments.push({ text: word, bold: false, italic: false });
    }

    if (i < words.length - 1) {
      segments[segments.length - 1].text += " ";
    }
  }

  return segments.length > 0
    ? segments
    : [{ text, bold: false, italic: false }];
}

export function drawFormattedText(
  ctx: CanvasRenderingContext2D,
  text: string | null | undefined,
  x: number,
  y: number,
  fontSize: number,
  defaultColor: string,
  fontFamily: string = "myText",
  textAlign: CanvasTextAlign = "left",
  formattingMetadata?: WordFormatting[],
) {
  if (!text || typeof text !== "string") return;

  ctx.textBaseline = "top";

  const segments = parseFormattedTextWithMetadata(text, formattingMetadata);
  let currentX = x;

  let totalWidth = 0;
  for (const segment of segments) {
    const style = segment.italic ? "italic" : "normal";
    const weight = segment.bold ? "bold" : "normal";
    ctx.font = `${style} ${weight} ${fontSize}pt ${fontFamily}`;
    totalWidth += ctx.measureText(segment.text).width;
  }

  if (textAlign === "center") currentX = x - totalWidth / 2;
  else if (textAlign === "right") currentX = x - totalWidth;

  for (const segment of segments) {
    ctx.save();
    const style = segment.italic ? "italic" : "normal";
    const weight = segment.bold ? "bold" : "normal";
    ctx.font = `${style} ${weight} ${fontSize}pt ${fontFamily}`;
    ctx.fillStyle = segment.color || defaultColor;
    ctx.textAlign = "left"; // Always left for individual segments

    ctx.fillText(segment.text, currentX, y);
    currentX += ctx.measureText(segment.text).width;
    ctx.restore();
  }
}

// Draws icons embedded in description text (e.g. "+2$"), separate from the legacy price icons.
export function drawDescriptionIcon(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  scale: number = 1,
  fontFamily = "serif",
  fontSize: number = 16,
) {
  const iconReplacedWithSpaces = "   ";
  const shadowDistance = 10;

  function getIconListing(icon: string) {
    return ICONS[icon] || null;
  }

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const words = text.split(" ");
  let currentX = x;

  for (let i = 0; i < words.length; i++) {
    let word = words[i];
    ctx.save();

    while (word) {
      const match = word.match(iconWithNumbersPatternSingle);
      if (!match) {
        ctx.font = `${fontSize}px ${fontFamily}`;
        ctx.fillText(word, currentX, y);
        currentX += ctx.measureText(word + " ").width;
        break;
      }

      const familyOriginal = fontFamily;
      const localY = y;
      const localScale = scale * 0.22; // Increased scale for description icons to make them visible

      ctx.font = `${fontSize}pt ${familyOriginal}`;
      const halfWidthOfSpaces =
        ctx.measureText(iconReplacedWithSpaces).width / 2 + 2;

      const iconKey = match[2];
      const iconData = getIconListing(iconKey);

      ctx.save();

      // Draw number prefix if present (match[1])
      if (
        !match[1] &&
        (match[0].charAt(0) === "+" || match[0].charAt(0) === "-")
      ) {
        match[1] = match[0].charAt(0);
      }
      if (match[1]) {
        if (!ctx.font.includes("bold")) ctx.font = `bold ${ctx.font}`;
        ctx.fillText(match[1], currentX, localY);
        currentX += ctx.measureText(match[1]).width + 10 * localScale;
      }

      currentX += halfWidthOfSpaces;

      if (iconData) {
        const iconImg = new Image();
        iconImg.src = `/card-resources/${iconData[0]}.png`;

        const drawIcon = () => {
          ctx.save();
          ctx.translate(currentX, localY);
          ctx.scale(localScale, localScale);

          ctx.shadowBlur = 25;
          ctx.shadowOffsetX = localScale * shadowDistance;
          ctx.shadowOffsetY = localScale * shadowDistance;
          ctx.drawImage(iconImg, iconImg.width / -2, iconImg.height / -2);
          ctx.shadowColor = "transparent";

          // Draw number on icon if present (match[3])
          if (match[3]) {
            ctx.textAlign = "center";
            ctx.fillStyle = iconData[1]; // Text color from icon definition
            let cost = match[3];
            let bigNumberScale = 1;
            let nx = localScale > 1.4 ? 0 : (-5 * localScale) ^ 2;
            const ny =
              localScale > 1
                ? 6 * localScale
                : localScale > 0.7
                  ? 12 * localScale
                  : localScale > 0.5
                    ? 24 * localScale
                    : 48 * localScale;

            if (cost.length >= 2) {
              let specialCost: string | null = cost.slice(-1);
              let specialCostSize = 45;
              let syShift = 0;

              if (specialCost === "*") {
                specialCostSize = 1;
                syShift = 10;
                if (cost.length > 2) bigNumberScale = 1.5 / (cost.length - 1);
              } else if (specialCost === "+") {
                specialCost = "✚";
                specialCostSize = 2;
                if (cost.length > 2) bigNumberScale = 1.5 / (cost.length - 1);
              } else {
                specialCost = null;
                bigNumberScale = 1.5 / cost.length;
              }

              if (specialCost != null) {
                cost = cost.slice(0, -1) + " ";
                ctx.font = `bold ${specialCostSize}pt ${familyOriginal}`;
                let sx =
                  localScale > 1 ? (35 / 2) * localScale : 35 * localScale;
                let sy =
                  localScale > 1
                    ? -15 * localScale
                    : 10 * localScale - 25 * localScale;
                if (cost.length >= 3) {
                  // nx/sx tweak for 2+ digit special costs - kept from the legacy renderer.
                  nx -= specialCostSize * (1 / 3);
                  sx += specialCostSize * (1 / 3);
                }
                sy += syShift * localScale;
                ctx.fillText(specialCost, sx, sy);
              }
            }

            const numberSize = 120; // Increased numbers for description icons
            ctx.font = `bold ${numberSize * bigNumberScale}px ${familyOriginal}`;
            ctx.fillText(cost, nx, ny);
          }

          ctx.restore();
        };

        if (iconImg.complete) drawIcon();
        else iconImg.onload = drawIcon;
      }

      ctx.restore();
      currentX += halfWidthOfSpaces;
      word = match[4]; // Continue with remaining part of word
    }

    ctx.restore();
  }
}
