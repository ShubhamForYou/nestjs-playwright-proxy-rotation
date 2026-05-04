import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatGroq } from '@langchain/groq';
import { Platform } from '../utils/detect-platform';

type CleanedProductContent = {
  title: string | null;
  metaDescription: string | null;
  imageCandidates: string[];
  text: string;
};

@Injectable()
export class ProductExtractionLlmService {
  private readonly logger = new Logger(ProductExtractionLlmService.name);
  private readonly model: ChatGroq;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GROQ_API_KEY');
    const modelName =
      this.configService.get<string>('GROQ_MODEL') ||
      'llama-3.3-70b-versatile';

    if (!apiKey) {
      this.logger.warn(
        'GROQ_API_KEY is missing. LLM extraction will fail until it is configured.',
      );
    }

    this.model = new ChatGroq({
      apiKey,
      model: modelName,
      temperature: 0,
    });
  }

  async extractProductJson(
    cleanedContent: CleanedProductContent,
    url: string,
    platform: Exclude<Platform, 'UNKNOWN'>,
  ): Promise<unknown> {
    try {
      const prompt = this.buildPrompt(cleanedContent, url, platform);

      const response = await this.model.invoke(prompt);
      const responseText = this.getResponseText(response.content);

      const jsonText = this.extractJsonBlock(responseText);

      return JSON.parse(jsonText);
    } catch (error) {
      this.logger.error(
        `LLM extraction failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      if (error instanceof SyntaxError) {
        throw new BadGatewayException(
          'LLM returned invalid JSON. Extraction failed.',
        );
      }

      throw new ServiceUnavailableException(
        'Product extraction LLM service failed.',
      );
    }
  }

  private buildPrompt(
    cleanedContent: CleanedProductContent,
    url: string,
    platform: Exclude<Platform, 'UNKNOWN'>,
  ): string {
    return `
You are an ecommerce product extraction engine.

Your task:
Extract structured product data from the provided ${platform} product page content.

Rules:
- Return JSON only.
- Do not return markdown.
- Do not wrap response in code fences.
- Do not add explanation.
- If a field is missing, use null or empty array/object.
- Prices must be numbers when possible.
- Keep original visible price text also.
- Extract all available offers/deals from the content.
- Do not hallucinate unavailable data.
- Use confidence LOW if page seems blocked/incomplete.
- Use confidence HIGH only if title, price, and offers/rating data are clearly present.

Return exactly this JSON shape:

{
  "platform": "${platform}",
  "url": "${url}",
  "product": {
    "title": "",
    "brand": null,
    "description": null,
    "category": null,
    "images": [],
    "specifications": {}
  },
  "pricing": {
    "currentPriceText": null,
    "currentPrice": null,
    "originalPriceText": null,
    "originalPrice": null,
    "discountText": null
  },
  "rating": {
    "ratingText": null,
    "ratingValue": null,
    "totalRatingsText": null,
    "totalReviewsText": null
  },
  "offers": {
    "coupons": [],
    "bankOffers": [],
    "exchangeOffers": [],
    "noCostEmiOffers": [],
    "generalOffers": []
  },
  "availability": {
    "inStock": null,
    "availabilityText": null,
    "deliveryText": null
  },
  "seller": {
    "name": null,
    "rating": null
  },
  "metadata": {
    "extractedAt": "${new Date().toISOString()}",
    "source": "PLAYWRIGHT_LLM",
    "confidence": "MEDIUM"
  }
}

Helpful page hints:
Title: ${cleanedContent.title || 'null'}
Meta Description: ${cleanedContent.metaDescription || 'null'}
Image Candidates: ${JSON.stringify(cleanedContent.imageCandidates)}

Page Content:
${cleanedContent.text}
`;
  }

  private getResponseText(content: unknown): string {
    if (typeof content === 'string') {
      return content;
    }

    if (Array.isArray(content)) {
      return content
        .map((item) => {
          if (typeof item === 'string') {
            return item;
          }

          if (
            item &&
            typeof item === 'object' &&
            'text' in item &&
            typeof item.text === 'string'
          ) {
            return item.text;
          }

          return '';
        })
        .join('');
    }

    return String(content);
  }

  private extractJsonBlock(responseText: string): string {
    const trimmed = responseText.trim();

    const codeFenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (codeFenceMatch?.[1]) {
      return codeFenceMatch[1].trim();
    }

    const firstBraceIndex = trimmed.indexOf('{');
    const lastBraceIndex = trimmed.lastIndexOf('}');

    if (firstBraceIndex === -1 || lastBraceIndex === -1) {
      throw new SyntaxError('No JSON object found in LLM response.');
    }

    return trimmed.slice(firstBraceIndex, lastBraceIndex + 1);
  }
}