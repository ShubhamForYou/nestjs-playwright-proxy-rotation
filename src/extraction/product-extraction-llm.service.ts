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
      this.configService.get<string>('GROQ_MODEL') || 'llama-3.3-70b-versatile';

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
You are an ecommerce product extraction and product intelligence engine.

Your task:
Extract structured product data from the provided ${platform} product page content and generate careful buyer-focused insights.

Critical rules:
- Return JSON only.
- Do not return markdown.
- Do not wrap the response in code fences.
- Do not add explanation outside JSON.
- Do not hallucinate unavailable data.
- Generate insights only from the provided page content.
- If page content is weak, blocked, incomplete, or missing product details, keep fields null/empty and set confidence LOW.
- If a field is missing, use null or empty array/object.
- Prices must be numbers when possible.
- Keep original visible price text also.
- Extract all visible offers/deals from the content.
- generalOffers must be an array of objects with title, description, and type.
- buyingRecommendation must be cautious and based only on visible data.
- dealQuality should be UNKNOWN when price/discount/offers are unclear.
- extractedSignals must explain what visible data was used for insights.
- Use confidence HIGH only if title, price, rating/reviews, and offer/availability data are clearly present.
- Use confidence MEDIUM if title and price are present but some sections are partial.
- Use confidence LOW if title or price is missing, or page seems blocked/incomplete.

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
    "generalOffers": [
      {
        "title": "",
        "description": null,
        "type": "GENERAL"
      }
    ]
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
  "insights": {
    "summary": null,
    "keyHighlights": [],
    "bestFor": [],
    "pros": [],
    "cons": [],
    "buyingRecommendation": null,
    "dealQuality": "UNKNOWN",
    "extractedSignals": []
  },
  "metadata": {
    "extractedAt": "${new Date().toISOString()}",
    "source": "PLAYWRIGHT_LLM",
    "confidence": "MEDIUM"
  }
}

Insight generation guidance:
- summary: 1 short sentence describing what this product is.
- keyHighlights: visible product highlights such as warranty, material, RAM/storage, fit, features, delivery, return policy, etc.
- bestFor: likely user types or use cases based only on visible content.
- pros: positive points clearly supported by visible content.
- cons: only mention limitations clearly visible in the content OR missing/unclear important information. Do not claim a product lacks a feature unless the page explicitly says so. Prefer wording like "Warranty information was not clearly visible" instead of "No warranty".
- buyingRecommendation: one short practical recommendation.
- dealQuality:
  - EXCELLENT only if strong visible discount + offers + good rating are present.
  - GOOD if price/discount or offers look clearly favorable.
  - FAIR if limited offers/discount information is available.
  - POOR if visible data suggests weak deal value.
  - UNKNOWN if price/deal data is missing or page is incomplete.
- extractedSignals: list visible signals used, for example "Price was visible", "Rating was visible", "Bank offers were visible", "Warranty was visible", "Page appeared incomplete".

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

    const codeFenceMatch = trimmed.match(/```(?:json)?\\s*([\\s\\S]*?)```/i);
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
