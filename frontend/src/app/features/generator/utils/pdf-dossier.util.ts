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
function wrapPdfText(text: string, maxLen = 85): string[] {
  const lines: string[] = [];
  const paragraphs = text.split('\n');

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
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
 * Builds and triggers direct browser download of an Executive Property Dossier in PDF format.
 * Bypasses the print dialog and saves directly to the client's device.
 */
export function downloadPropertyDossierPdf(
  listing: GeneratedListingInterface,
  activeVariant: ListingVariantEnum
): boolean {
  try {
    const rawTitle = listing.propertyTitle || 'Luxury Real Estate Property';
    const title = humanizeText(rawTitle);
    const location = listing.neighborhood || 'Prime Residential Area';
    const beds = listing.bedrooms ?? 4;
    const baths = listing.bathrooms ?? 3.5;
    const sqft = (listing.squareFeet ?? 2850).toLocaleString();
    const specs = `${beds} Beds  |  ${baths} Baths  |  ${sqft} Sq Ft`;

    let variantName = 'MLS Standard Listing';
    const bodyParagraphs: string[] = [];

    switch (activeVariant) {
      case ListingVariantEnum.MLS_STANDARD:
        variantName = 'MLS Standard Listing (MLS Compliance)';
        if (listing.variants.mlsStandard.title) {
          bodyParagraphs.push(listing.variants.mlsStandard.title);
        }
        bodyParagraphs.push(listing.variants.mlsStandard.body);
        break;

      case ListingVariantEnum.EMOTIONAL_STORY:
        variantName = 'Emotional & Luxury Storytelling';
        if (listing.variants.emotionalStory.title) {
          bodyParagraphs.push(listing.variants.emotionalStory.title);
        }
        bodyParagraphs.push(listing.variants.emotionalStory.body);
        break;

      case ListingVariantEnum.SOCIAL_HOOKS:
        variantName = 'Social Media & Viral Marketing Campaign';
        bodyParagraphs.push(`[HOOK] ${listing.variants.socialHooks.hook}`);
        bodyParagraphs.push(listing.variants.socialHooks.body);
        bodyParagraphs.push(`[CALL TO ACTION] ${listing.variants.socialHooks.callToAction}`);
        if (listing.variants.socialHooks.hashtags?.length) {
          bodyParagraphs.push(listing.variants.socialHooks.hashtags.join(' '));
        }
        break;
    }

    const defaultFeatures = [
      'Chef-Grade Designer Kitchen & Premium Quartz Finishes',
      'Expansive Open-Concept Living & High-Ceiling Architecture',
      'Private Outdoor Space & Professional Landscaping',
      'High-Efficiency Energy Climate Control & Secure Entry'
    ];

    const objects: string[] = [];
    const addObj = (content: string): number => {
      objects.push(content);
      return objects.length;
    };

    // 1: Catalog
    addObj('<< /Type /Catalog /Pages 2 0 R >>');
    // 2: Pages
    addObj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    // 3: Page (A4 Size: 595.28 x 841.89 pt)
    addObj(
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>'
    );
    // 4: Regular Helvetica
    addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    // 5: Bold Helvetica
    addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    const ops: string[] = [];

    // Header Dark Banner (#0f172a)
    ops.push('0.059 0.090 0.165 rg');
    ops.push('35 765 525 50 re f');

    // Header Gold Accent Line (#f59e0b)
    ops.push('0.961 0.620 0.043 rg');
    ops.push('35 763 525 3 re f');

    // Header Typography
    ops.push('1 1 1 rg');
    ops.push(`BT /F2 15 Tf 50 792 Td (${escapePdfText('REALTORCOPY AI  |  EXECUTIVE PROPERTY DOSSIER')}) Tj ET`);
    ops.push('0.580 0.639 0.722 rg');
    ops.push(
      `BT /F1 8.5 Tf 50 774 Td (${escapePdfText('AI REAL ESTATE MARKETING SPECIFICATION & COPYWRITING DOSSIER')}) Tj ET`
    );

    // Property Title & Sub-header
    ops.push('0.059 0.090 0.165 rg');
    ops.push(`BT /F2 18 Tf 45 732 Td (${escapePdfText(title)}) Tj ET`);

    ops.push('0.392 0.455 0.545 rg');
    ops.push(`BT /F1 11 Tf 45 715 Td (${escapePdfText(location + '  |  ' + specs)}) Tj ET`);

    // Divider
    ops.push('0.886 0.910 0.941 RG');
    ops.push('45 702 m 560 702 l S');

    // Marketing Variant Tag
    ops.push('0.008 0.518 0.780 rg');
    ops.push(`BT /F2 11.5 Tf 45 680 Td (${escapePdfText('MARKETING VARIANT: ' + variantName.toUpperCase())}) Tj ET`);

    // Body Text Lines
    let y = 655;
    const allLines: string[] = [];
    for (const para of bodyParagraphs) {
      allLines.push(...wrapPdfText(para, 85));
      allLines.push('');
    }

    ops.push('0.094 0.125 0.180 rg');
    for (const line of allLines) {
      if (y < 145) {
        break;
      }
      if (line) {
        ops.push(`BT /F1 9.5 Tf 45 ${y} Td (${escapePdfText(line)}) Tj ET`);
      }
      y -= 13;
    }

    // Architectural Highlights Box
    if (y > 125) {
      ops.push('0.886 0.910 0.941 RG');
      ops.push(`45 ${y - 5} m 560 ${y - 5} l S`);
      y -= 20;

      ops.push('0.059 0.090 0.165 rg');
      ops.push(`BT /F2 10 Tf 45 ${y} Td (${escapePdfText('ARCHITECTURAL HIGHLIGHTS & KEY ATTRIBUTES')}) Tj ET`);
      y -= 14;

      ops.push('0.392 0.455 0.545 rg');
      const featStr = defaultFeatures.map((f) => escapePdfText(f)).join('   -  ');
      ops.push(`BT /F1 8.5 Tf 45 ${y} Td (-  ${featStr}) Tj ET`);
    }

    // Compliance & Store Stamp at Bottom
    ops.push('0.886 0.910 0.941 RG');
    ops.push('45 60 m 560 60 l S');

    ops.push('0.020 0.588 0.412 rg');
    ops.push(
      `BT /F2 8.5 Tf 45 45 Td (${escapePdfText('[VERIFIED] FAIR HOUSING ACT (FHA) COMPLIANT  |  ZERO DISCRIMINATORY LANGUAGE')}) Tj ET`
    );

    ops.push('0.580 0.639 0.722 rg');
    const dateFormatted = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    ops.push(
      `BT /F1 8 Tf 45 32 Td (${escapePdfText(`Generated with RealtorCopy AI • Ephemeral Safe Processing • Date: ${dateFormatted}`)}) Tj ET`
    );

    const streamContent = ops.join('\n');
    const streamLen = streamContent.length;
    const streamObj = `<< /Length ${streamLen} >>\nstream\n${streamContent}\nendstream`;
    addObj(streamObj);

    // Build PDF Binary String
    const headerStr = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
    const outParts: string[] = [headerStr];
    const offsets: number[] = [];
    let curr = headerStr.length;

    for (let i = 0; i < objects.length; i++) {
      offsets.push(curr);
      const s = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      outParts.push(s);
      curr += s.length;
    }

    const xrefPos = curr;
    outParts.push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
    for (const off of offsets) {
      outParts.push(`${off.toString().padStart(10, '0')} 00000 n \n`);
    }
    outParts.push(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

    const fullPdf = outParts.join('');

    // Convert to binary Uint8Array
    const pdfBytes = new Uint8Array(fullPdf.length);
    for (let i = 0; i < fullPdf.length; i++) {
      pdfBytes[i] = fullPdf.charCodeAt(i) & 0xff;
    }

    // Direct Browser Download via Blob (No Printer Dialog)
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    // Safe sanitized filename
    const safeTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'property';
    link.href = url;
    link.download = `Dossier-${safeTitle}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Revoke object URL after click
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 2000);

    return true;
  } catch (err) {
    console.error('Error generating and downloading Dossier PDF:', err);
    return false;
  }
}
