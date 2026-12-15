import { GeneratedListingInterface } from '../interfaces/generated-listing.interface';
import { humanizeText } from '../mappers/listing.mapper';

export type FlyerFormat = 'story' | 'post';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length >= maxLines) return lines;
      }
      current = word;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => reject(new Error('Image load timeout')), 5000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('Image load failed'));
    };
    img.src = src;
  });
}

/**
 * Generates a high-resolution, ready-to-post luxury real estate marketing flyer (JPEG Data URL)
 * combining the property's photo, specs, highlights, hook, and agent contact card.
 * - 'story': 1080x1920 (9:16) for WhatsApp Status / Instagram Stories
 * - 'post':  1080x1350 (4:5)  for Instagram Feed / Facebook / WhatsApp Chat
 */
export async function generateSocialFlyerDataUrl(
  listing: GeneratedListingInterface,
  format: FlyerFormat = 'story'
): Promise<string> {
  const width = 1080;
  const height = format === 'story' ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const fontStack = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const isSpanish = (listing.language || '').startsWith('ES');

  // 1. Background & Full-Bleed Property Photo (Cover Crop)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, height);

  const photoSrc = listing.photoUrl || 'assets/images/villa.jpg';
  try {
    const img = await loadImage(photoSrc);
    const nw = img.naturalWidth || width;
    const nh = img.naturalHeight || height;
    const scale = Math.max(width / nw, height / nh);
    const drawW = nw * scale;
    const drawH = nh * scale;
    const dx = (width - drawW) / 2;
    const dy = (height - drawH) * 0.35;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  } catch {
    // Keep dark luxury backdrop if image fails
  }

  // 2. Editorial Gradient Scrim for crystal-clear typography
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.28, 'rgba(15, 23, 42, 0.08)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.65)');
  grad.addColorStop(0.78, 'rgba(15, 23, 42, 0.94)');
  grad.addColorStop(1, '#090e1a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const pad = 64;

  // 3. Top Header Badges: "JUST LISTED" + Price Pill
  const topY = format === 'story' ? 96 : 64;
  const statusLabel = isSpanish ? '★ EN VENTA · EXCLUSIVO' : '★ JUST LISTED';

  ctx.font = `800 26px ${fontStack}`;
  const statusWidth = ctx.measureText(statusLabel).width + 52;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  drawRoundedRect(ctx, pad, topY, statusWidth, 56, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.textBaseline = 'middle';
  ctx.fillText(statusLabel, pad + 26, topY + 29);

  // Price Pill on top right
  const priceText = listing.priceDisplay || '$850,000';
  ctx.font = `800 32px ${fontStack}`;
  const priceW = ctx.measureText(priceText).width + 52;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, width - pad - priceW, topY, priceW, 56, 28);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillText(priceText, width - pad - priceW + 26, topY + 29);

  // 4. Bottom Content Layout
  const hasAgent = Boolean(
    listing.agentContact &&
      (listing.agentContact.fullName || listing.agentContact.phone || listing.agentContact.email)
  );
  const agentCardHeight = hasAgent ? 156 : 0;
  const bottomEdge = height - (format === 'story' ? 88 : 56);
  let cursorY = bottomEdge - agentCardHeight;

  // 4a. Agent Contact Card at very bottom
  if (hasAgent && listing.agentContact) {
    const cardY = bottomEdge - 132;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    drawRoundedRect(ctx, pad, cardY, width - pad * 2, 132, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Gold left accent bar
    ctx.fillStyle = '#fbbf24';
    drawRoundedRect(ctx, pad + 20, cardY + 24, 6, 84, 3);
    ctx.fill();

    ctx.textBaseline = 'top';
    ctx.font = `700 20px ${fontStack}`;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(isSpanish ? 'CONTACTO DIRECTO' : 'LISTING AGENT', pad + 44, cardY + 22);

    ctx.font = `800 32px ${fontStack}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(listing.agentContact.fullName || 'Listing Agent', pad + 44, cardY + 50);

    const contactLine = [listing.agentContact.phone, listing.agentContact.email].filter(Boolean).join('   •   ');
    ctx.font = `600 24px ${fontStack}`;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(contactLine, pad + 44, cardY + 90);

    cursorY = cardY - 34;
  }

  // 4b. Hook / Headline Caption
  const hookText =
    listing.variants.socialHooks.hook ||
    listing.variants.emotionalStory.title ||
    '';
  if (hookText) {
    ctx.font = `500 28px ${fontStack}`;
    const hookLines = wrapCanvasText(ctx, hookText, width - pad * 2, 2);
    const lineH = 38;
    cursorY -= hookLines.length * lineH;
    ctx.fillStyle = '#e2e8f0';
    ctx.textBaseline = 'top';
    hookLines.forEach((line, idx) => {
      ctx.fillText(line, pad, cursorY + idx * lineH);
    });
    cursorY -= 28;
  }

  // 4c. Specs Strip (Frosted Glass Pill)
  const beds = listing.bedrooms ?? 4;
  const baths = listing.bathrooms ?? 3;
  const sqft = (listing.squareFeet ?? 2850).toLocaleString();
  const specsStr = isSpanish
    ? `${beds} Hab.   •   ${baths} Baños   •   ${sqft} Sq Ft`
    : `${beds} Beds   •   ${baths} Baths   •   ${sqft} Sq Ft`;

  cursorY -= 72;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  drawRoundedRect(ctx, pad, cursorY, width - pad * 2, 72, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = `700 29px ${fontStack}`;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(specsStr, pad + 28, cursorY + 37);
  cursorY -= 26;

  // 4d. Property Title (Big Editorial Display)
  const cleanTitle = humanizeText(listing.propertyTitle || 'Luxury Residence');
  ctx.font = `800 54px ${fontStack}`;
  const titleLines = wrapCanvasText(ctx, cleanTitle, width - pad * 2, 2);
  const titleLineH = 64;
  cursorY -= titleLines.length * titleLineH;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'top';
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, pad, cursorY + idx * titleLineH);
  });
  cursorY -= 20;

  // 4e. Location Tag
  const location = (listing.neighborhood || 'Prime Location').toUpperCase();
  cursorY -= 32;
  ctx.font = `800 24px ${fontStack}`;
  ctx.fillStyle = '#38bdf8';
  ctx.textBaseline = 'top';
  ctx.fillText(`📍 ${location}`, pad, cursorY);

  return canvas.toDataURL('image/jpeg', 0.92);
}
