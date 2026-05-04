import { Injectable, Logger } from '@nestjs/common';
import * as cheerio from 'cheerio';

type CleanedProductContent = {
  title: string | null;
  metaDescription: string | null;
  imageCandidates: string[];
  text: string;
};

@Injectable()
export class ContentCleanerService {
  private readonly logger = new Logger(ContentCleanerService.name);
  private readonly maxTextLength = 18000;

  clean(html: string): CleanedProductContent {
    try {
      const $ = cheerio.load(html);

      $('script, style, noscript, svg, iframe').remove();
      $('nav, footer, header').remove();
      $('[aria-hidden="true"]').remove();

      const title =
        $('title').first().text().trim() ||
        $('h1').first().text().trim() ||
        null;

      const metaDescription =
        $('meta[name="description"]').attr('content')?.trim() ||
        $('meta[property="og:description"]').attr('content')?.trim() ||
        null;

      const imageCandidates = this.extractImages($);

      const importantSelectors = [
        'h1',
        '#productTitle',
        '#title',
        '#priceblock_ourprice',
        '#priceblock_dealprice',
        '.a-price',
        '#availability',
        '#feature-bullets',
        '#productDetails_feature_div',
        '#detailBullets_feature_div',
        '[data-testid]',
        '[class*="offer"]',
        '[class*="price"]',
        '[class*="rating"]',
        '[class*="review"]',
        '[class*="delivery"]',
        '[class*="seller"]',
        'body',
      ];

      const textParts: string[] = [];

      for (const selector of importantSelectors) {
        const selectedText = $(selector).text().replace(/\s+/g, ' ').trim();

        if (selectedText && selectedText.length > 20) {
          textParts.push(selectedText);
        }
      }

      const dedupedText = this.dedupeLines(textParts.join('\n'));

      return {
        title,
        metaDescription,
        imageCandidates,
        text: dedupedText.slice(0, this.maxTextLength),
      };
    } catch (error) {
      this.logger.error(
        `Failed to clean HTML content: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      return {
        title: null,
        metaDescription: null,
        imageCandidates: [],
        text: html.slice(0, this.maxTextLength),
      };
    }
  }

  private extractImages($: cheerio.CheerioAPI): string[] {
    const images = new Set<string>();

    const ogImage = $('meta[property="og:image"]').attr('content');
    if (ogImage) {
      images.add(ogImage);
    }

    $('img').each((_, element) => {
      const src =
        $(element).attr('src') ||
        $(element).attr('data-src') ||
        $(element).attr('data-old-hires');

      if (src && src.startsWith('http')) {
        images.add(src);
      }
    });

    return Array.from(images).slice(0, 10);
  }

  private dedupeLines(text: string): string {
    const seen = new Set<string>();

    return text
      .split('\n')
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter((line) => {
        if (!line || line.length < 3) {
          return false;
        }

        if (seen.has(line)) {
          return false;
        }

        seen.add(line);
        return true;
      })
      .join('\n');
  }
}
