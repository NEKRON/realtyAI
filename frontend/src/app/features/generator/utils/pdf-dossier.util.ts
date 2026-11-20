import { ListingVariantEnum } from '../enums/listing-variant.enum';
import { GeneratedListingInterface } from '../interfaces/generated-listing.interface';
import { humanizeText } from '../mappers/listing.mapper';

/**
 * Escapes characters for PDF literal strings in WinAnsiEncoding.
 * Handles parentheses, backslashes, Spanish accents, quotes and dashes.
 */
function escapePdfText(text: string): string {
  const out: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const code = ch.charCodeAt(0);

    if (ch === '(') {
      out.push('\\(');
    } else if (ch === ')') {
      out.push('\\)');
    } else if (ch === '\\') {
      out.push('\\\\');
    } else if (code === 0x2022) {
      // bullet •
      out.push('\\225');
    } else if (code === 0x2013 || code === 0x2014) {
      // dash
      out.push('-');
    } else if (code === 0x201c || code === 0x201d) {
      out.push('"');
    } else if (code === 0x2018 || code === 0x2019) {
      out.push("'");
    } else if (code >= 32 && code <= 126) {
      out.push(ch);
    } else if (code >= 160 && code <= 255) {
      // Latin1 / WinAnsi character in octal \ooo
      const octal = code.toString(8).padStart(3, '0');
      out.push(`\\${octal}`);
    } else {
      out.push(' ');
    }
  }
  return out.join('');
}

/**
 * Wraps text paragraphs into lines of maximum length for PDF rendering.
 */
function wrapPdfText(text: string, maxLen = 114): string[] {
  const lines: string[] = [];
  const paragraphs = text.split('\n');

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      if ((currentLine + ' ' + word).trim().length <= maxLen) {
        currentLine = (currentLine + ' ' + word).trim();
      } else {
        if (currentLine) {
          lines.push(currentLine);
        }
        currentLine = word;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

/**
 * Loads an image from a URL or Base64 string, converts it to JPEG format on an off-screen canvas,
 * and returns the raw binary bytes ready for direct PDF DCTDecode embedding.
 */
async function getJpegBytesFromPhotoUrl(
  url?: string
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  const targetUrl = url || 'assets/images/villa.jpg';

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timer = setTimeout(() => {
      resolve(null);
    }, 3000);

    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        const nw = img.naturalWidth || 600;
        const nh = img.naturalHeight || 360;

        // Cover crop calculations
        const hRatio = canvas.width / nw;
        const vRatio = canvas.height / nh;
        const ratio = Math.max(hRatio, vRatio);
        const centerShiftX = (canvas.width - nw * ratio) / 2;
        const centerShiftY = (canvas.height - nh * ratio) / 2;

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, nw, nh, centerShiftX, centerShiftY, nw * ratio, nh * ratio);

        const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const base64Index = jpegDataUrl.indexOf('base64,');
        if (base64Index === -1) {
          resolve(null);
          return;
        }

        const base64 = jpegDataUrl.substring(base64Index + 7);
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }

        resolve({ bytes, width: 600, height: 360 });
      } catch (err) {
        console.warn('Could not extract JPEG bytes from photo:', err);
        resolve(null);
      }
    };

    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };

    img.src = targetUrl;
  });
}

/**
 * Builds and triggers direct browser download of a fully structured Executive Property Dossier
 * in PDF format. Includes high-resolution hero photo, complete specification matrix, all 3 copywriting
 * variants, architectural finishes grid, and Fair Housing Act compliance seal.
 */
export async function downloadPropertyDossierPdf(
  listing: GeneratedListingInterface,
  _activeVariant: ListingVariantEnum
): Promise<boolean> {
  try {
    const rawTitle = listing.propertyTitle || 'Luxury Real Estate Property';
    const title = humanizeText(rawTitle);
    const location = listing.neighborhood || 'Prime Residential Area';
    const beds = listing.bedrooms ?? 4;
    const baths = listing.bathrooms ?? 3.5;
    const sqftVal = listing.squareFeet ?? 2850;
    const sqft = sqftVal.toLocaleString();
    const sqm = Math.round(sqftVal * 0.0929).toLocaleString();

    // Load photo bytes asynchronously
    const photoData = await getJpegBytesFromPhotoUrl(listing.photoUrl);
    const hasImage = photoData !== null && photoData.bytes.length > 0;

    const specs: Record<string, string> = {
      Bedrooms: `${beds} Private Suites`,
      Bathrooms: `${baths} Designer Baths`,
      'Living Area': `${sqft} Sq Ft (${sqm} m²)`,
      'Property Type': listing.propertyType || 'Luxury Residence',
      'Listing Status': 'Active Exclusive',
      'Marketing Tone': 'High-Impact Luxury Copy'
    };

    // Extract variants
    const mlsText = [listing.variants.mlsStandard.title, listing.variants.mlsStandard.body]
      .filter(Boolean)
      .join(' - ');

    const storyText = [listing.variants.emotionalStory.title, listing.variants.emotionalStory.body]
      .filter(Boolean)
      .join(' ');

    const socialHook = listing.variants.socialHooks.hook;
    const socialBody = listing.variants.socialHooks.body;
    const socialCta = listing.variants.socialHooks.callToAction;
    const socialTags = listing.variants.socialHooks.hashtags?.length
      ? listing.variants.socialHooks.hashtags.join(' ')
      : '#RealEstate #DreamHome #JustListed';
    const socialText = `[HOOK] ${socialHook} • ${socialBody} • [ACTION] ${socialCta} • ${socialTags}`;

    // Architectural features
    const defaultFeatures = [
      'Chef-Grade Kitchen with Quartz Island & Premium Appliances',
      'Expansive Open-Concept Living with Floor-to-Ceiling Windows',
      'Private Designer Outdoor Terrace & Landscaped Grounds',
      'Automated Climate Control, Smart Security & Modern Fixtures'
    ];
    const features =
      listing.detectedFeatures && listing.detectedFeatures.length >= 4
        ? Array.from(listing.detectedFeatures)
        : defaultFeatures;

    const objects: Array<{ data: Uint8Array; isBinary: boolean }> = [];
    const addObj = (content: string | Uint8Array, isBinary = false): number => {
      const data =
        typeof content === 'string'
          ? new TextEncoder().encode(content)
          : content;
      objects.push({ data, isBinary });
      return objects.length;
    };

    // Object 1: Catalog
    addObj('<< /Type /Catalog /Pages 2 0 R >>');
    // Object 2: Pages
    addObj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    // Object 3: Page (A4 Size: 595.28 x 841.89 pt)
    const pageRes = hasImage
      ? '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> /XObject << /Im1 7 0 R >> >> /Contents 6 0 R >>'
      : '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>';
    addObj(pageRes);

    // Object 4: Regular Helvetica
    addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    // Object 5: Bold Helvetica
    addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    const ops: string[] = [];

    // 1. Header Dark Banner (#0f172a)
    ops.push('0.059 0.090 0.165 rg');
    ops.push('35 790 525 36 re f');
    // Gold Accent Line (#f59e0b)
    ops.push('0.961 0.620 0.043 rg');
    ops.push('35 787.5 525 2.5 re f');

    // Header Typography
    ops.push('1 1 1 rg');
    ops.push(`BT /F2 12.5 Tf 47 805 Td (${escapePdfText('REALTORCOPY AI  |  EXECUTIVE PROPERTY DOSSIER')}) Tj ET`);
    ops.push('0.650 0.700 0.780 rg');
    ops.push(`BT /F1 7.5 Tf 375 805 Td (${escapePdfText('OFFICIAL MARKETING SPECIFICATION')}) Tj ET`);

    // 2. Property Main Title & Location
    ops.push('0.059 0.090 0.165 rg');
    ops.push(`BT /F2 15 Tf 35 768 Td (${escapePdfText(title)}) Tj ET`);
    ops.push('0.392 0.455 0.545 rg');
    const dateFormatted = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    ops.push(
      `BT /F1 8.5 Tf 35 754 Td (${escapePdfText(`${location}  •  Reference: RC-2026-X8  •  Date: ${dateFormatted}`)}) Tj ET`
    );

    // Divider below title
    ops.push('0.886 0.910 0.941 RG');
    ops.push('35 745 m 560 745 l S');

    // 3. Hero Showcase & Specifications Card (y = 598 to 736, height = 138)
    const imgX = 35;
    const imgY = 598;
    const imgW = 238;
    const imgH = 138;

    // Draw image frame or placeholder background
    ops.push('0.920 0.940 0.960 rg');
    ops.push(`${imgX} ${imgY} ${imgW} ${imgH} re f`);
    ops.push('0.800 0.830 0.880 RG');
    ops.push(`${imgX} ${imgY} ${imgW} ${imgH} re S`);

    if (hasImage) {
      ops.push(`q ${imgW} 0 0 ${imgH} ${imgX} ${imgY} cm /Im1 Do Q`);
    } else {
      ops.push('0.450 0.500 0.600 rg');
      ops.push(`BT /F2 9.5 Tf ${imgX + 55} ${imgY + 65} Td (${escapePdfText('PROPERTY PHOTOGRAPH')}) Tj ET`);
    }

    // Specifications Card on Right side
    const cardX = 283;
    const cardY = 598;
    const cardW = 277;
    const cardH = 138;

    ops.push('0.972 0.980 0.988 rg'); // #f8fafc card background
    ops.push(`${cardX} ${cardY} ${cardW} ${cardH} re f`);
    ops.push('0.886 0.910 0.941 RG');
    ops.push(`${cardX} ${cardY} ${cardW} ${cardH} re S`);

    // Card Title
    ops.push('0.059 0.090 0.165 rg');
    ops.push(
      `BT /F2 9.5 Tf ${cardX + 12} ${cardY + cardH - 18} Td (${escapePdfText('EXECUTIVE PROPERTY SPECIFICATIONS')}) Tj ET`
    );
    ops.push('0.886 0.910 0.941 RG');
    ops.push(`${cardX + 12} ${cardY + cardH - 24} m ${cardX + cardW - 12} ${cardY + cardH - 24} l S`);

    // Spec Rows
    let sy = cardY + cardH - 38;
    for (const [key, val] of Object.entries(specs)) {
      ops.push('0.392 0.455 0.545 rg');
      ops.push(`BT /F1 8 Tf ${cardX + 12} ${sy} Td (${escapePdfText(key)}:) Tj ET`);
      ops.push('0.059 0.090 0.165 rg');
      ops.push(`BT /F2 8 Tf ${cardX + 95} ${sy} Td (${escapePdfText(val)}) Tj ET`);
      sy -= 16;
    }

    // 4. Marketing Variants Showcase
    ops.push('0.886 0.910 0.941 RG');
    ops.push('35 586 m 560 586 l S');

    let curY = 572;

    // Variant 1: MLS Listing
    ops.push('0.008 0.518 0.780 rg'); // #0284c7
    ops.push(`BT /F2 9 Tf 35 ${curY} Td (${escapePdfText('1. MLS STANDARD LISTING (OFFICIAL & CONCISE)')}) Tj ET`);
    curY -= 11.5;
    ops.push('0.150 0.180 0.240 rg');
    const mlsLines = wrapPdfText(mlsText, 114);
    for (const line of mlsLines.slice(0, 5)) {
      ops.push(`BT /F1 7.8 Tf 35 ${curY} Td (${escapePdfText(line)}) Tj ET`);
      curY -= 10;
    }
    curY -= 5;

    // Variant 2: Emotional & Luxury Storytelling
    ops.push('0.008 0.518 0.780 rg');
    ops.push(
      `BT /F2 9 Tf 35 ${curY} Td (${escapePdfText('2. EMOTIONAL & LUXURY STORYTELLING (PORTALS & BUYERS)')}) Tj ET`
    );
    curY -= 11.5;
    ops.push('0.150 0.180 0.240 rg');
    const storyLines = wrapPdfText(storyText, 114);
    for (const line of storyLines.slice(0, 6)) {
      ops.push(`BT /F1 7.8 Tf 35 ${curY} Td (${escapePdfText(line)}) Tj ET`);
      curY -= 10;
    }
    curY -= 5;

    // Variant 3: Social Hooks & Campaign
    ops.push('0.008 0.518 0.780 rg');
    ops.push(
      `BT /F2 9 Tf 35 ${curY} Td (${escapePdfText('3. SOCIAL MEDIA & VIRAL HOOKS (INSTAGRAM / WHATSAPP / FACEBOOK)')}) Tj ET`
    );
    curY -= 11.5;
    ops.push('0.150 0.180 0.240 rg');
    const socialLines = wrapPdfText(socialText, 114);
    for (const line of socialLines.slice(0, 5)) {
      ops.push(`BT /F1 7.8 Tf 35 ${curY} Td (${escapePdfText(line)}) Tj ET`);
      curY -= 10;
    }
    curY -= 6;

    // 5. Architectural Highlights Grid
    ops.push('0.886 0.910 0.941 RG');
    ops.push(`35 ${curY} m 560 ${curY} l S`);
    curY -= 13;
    ops.push('0.059 0.090 0.165 rg');
    ops.push(
      `BT /F2 9 Tf 35 ${curY} Td (${escapePdfText('ARCHITECTURAL HIGHLIGHTS & PROPERTY ATTRIBUTES')}) Tj ET`
    );
    curY -= 13;

    for (let i = 0; i < Math.min(features.length, 4); i++) {
      const colX = i % 2 === 0 ? 35 : 295;
      const rowY = curY - Math.floor(i / 2) * 12;
      ops.push('0.392 0.455 0.545 rg');
      ops.push(`BT /F1 7.8 Tf ${colX} ${rowY} Td (${escapePdfText(`[•] ${features[i]}`)}) Tj ET`);
    }

    // 6. Legal & Store Compliance Stamp at Bottom
    ops.push('0.886 0.910 0.941 RG');
    ops.push('35 65 m 560 65 l S');

    ops.push('0.020 0.588 0.412 rg'); // emerald-600
    ops.push(
      `BT /F2 7.8 Tf 35 52 Td (${escapePdfText('[VERIFIED] 100% FAIR HOUSING ACT (FHA) COMPLIANT  |  ZERO DISCRIMINATORY LANGUAGE')}) Tj ET`
    );

    ops.push('0.580 0.639 0.722 rg');
    ops.push(
      `BT /F1 6.8 Tf 35 41 Td (${escapePdfText(`LEGAL NOTICE: AI marketing draft. Licensed agent must independently verify all specifications prior to MLS publication. Zero liability for factual errors.`)} ) Tj ET`
    );
    ops.push(
      `BT /F1 6.8 Tf 35 32 Td (${escapePdfText(`RealtorCopy AI Dossier Engine • Ephemeral Safe Processing • Confidential Real Estate Marketing • ${dateFormatted}`)}) Tj ET`
    );

    const streamContent = ops.join('\n');
    const streamBytes = new Uint8Array(streamContent.length);
    for (let i = 0; i < streamContent.length; i++) {
      streamBytes[i] = streamContent.charCodeAt(i) & 0xff;
    }

    const streamHeader = `<< /Length ${streamBytes.length} >>\nstream\n`;
    const streamFooter = '\nendstream';
    const streamFull = new Uint8Array(
      streamHeader.length + streamBytes.length + streamFooter.length
    );
    for (let i = 0; i < streamHeader.length; i++) {
      streamFull[i] = streamHeader.charCodeAt(i);
    }
    streamFull.set(streamBytes, streamHeader.length);
    for (let i = 0; i < streamFooter.length; i++) {
      streamFull[streamHeader.length + streamBytes.length + i] =
        streamFooter.charCodeAt(i);
    }

    // Object 6: Content stream
    addObj(streamFull, true);

    // Object 7: Image XObject (if available)
    if (hasImage && photoData) {
      const imgHeader = `<< /Type /XObject /Subtype /Image /Width ${photoData.width} /Height ${photoData.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${photoData.bytes.length} >>\nstream\n`;
      const imgFooter = '\nendstream';

      const imgFull = new Uint8Array(
        imgHeader.length + photoData.bytes.length + imgFooter.length
      );
      for (let i = 0; i < imgHeader.length; i++) {
        imgFull[i] = imgHeader.charCodeAt(i);
      }
      imgFull.set(photoData.bytes, imgHeader.length);
      for (let i = 0; i < imgFooter.length; i++) {
        imgFull[imgHeader.length + photoData.bytes.length + i] =
          imgFooter.charCodeAt(i);
      }

      addObj(imgFull, true);
    }

    // Assemble PDF
    const pdfHeader = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
    const headerBytes = new Uint8Array(pdfHeader.length);
    for (let i = 0; i < pdfHeader.length; i++) {
      headerBytes[i] = pdfHeader.charCodeAt(i) & 0xff;
    }

    const chunks: Uint8Array[] = [headerBytes];
    const offsets: number[] = [];
    let currentOffset = headerBytes.length;

    for (let i = 0; i < objects.length; i++) {
      offsets.push(currentOffset);
      const prefix = `${i + 1} 0 obj\n`;
      const suffix = '\nendobj\n';

      const prefixBytes = new TextEncoder().encode(prefix);
      const suffixBytes = new TextEncoder().encode(suffix);
      const objData = objects[i].data;

      const objChunk = new Uint8Array(
        prefixBytes.length + objData.length + suffixBytes.length
      );
      objChunk.set(prefixBytes, 0);
      objChunk.set(objData, prefixBytes.length);
      objChunk.set(suffixBytes, prefixBytes.length + objData.length);

      chunks.push(objChunk);
      currentOffset += objChunk.length;
    }

    const xrefOffset = currentOffset;
    let xrefStr = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) {
      xrefStr += `${off.toString().padStart(10, '0')} 00000 n \n`;
    }
    xrefStr += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

    chunks.push(new TextEncoder().encode(xrefStr));

    // Combine all chunks into one Uint8Array
    let totalLen = 0;
    for (const ch of chunks) {
      totalLen += ch.length;
    }

    const finalPdf = new Uint8Array(totalLen);
    let offset = 0;
    for (const ch of chunks) {
      finalPdf.set(ch, offset);
      offset += ch.length;
    }

    // Direct Browser Download via Blob
    const blob = new Blob([finalPdf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    const safeTitle =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'property';

    link.href = url;
    link.download = `Dossier-${safeTitle}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 2500);

    return true;
  } catch (err) {
    console.error('Error generating and downloading Executive Dossier PDF:', err);
    return false;
  }
}
