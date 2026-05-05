import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { chromium, type Browser, type BrowserContext } from 'playwright';
import { ProxyPoolService } from '../proxy/proxy-pool.service';
import { Platform } from '../utils/detect-platform';
import { AmazonPagePreparerService } from './page-preparers/amazon-page-preparer.service';
import { FlipkartPagePreparerService } from './page-preparers/flipkart-page-preparer.service';
import { MeeshoPagePreparerService } from './page-preparers/meesho-page-preparer.service';

@Injectable()
export class PlaywrightScraperService {
  private readonly logger = new Logger(PlaywrightScraperService.name);
  private readonly maxRetries: number;
  private readonly headless: boolean;

  constructor(
    private readonly configService: ConfigService,
    private readonly proxyPoolService: ProxyPoolService,
    private readonly amazonPagePreparerService: AmazonPagePreparerService,
    private readonly flipkartPagePreparerService: FlipkartPagePreparerService,
    private readonly meeshoPagePreparerService: MeeshoPagePreparerService,
  ) {
    this.maxRetries = Number(
      this.configService.get<string>('SCRAPE_MAX_RETRIES', '3'),
    );

    this.headless =
      this.configService.get<string>('PLAYWRIGHT_HEADLESS', 'true') === 'true';
  }

  async getHtml(
    url: string,
    platform: Exclude<Platform, 'UNKNOWN'>,
  ): Promise<string> {
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      const proxyUrl = this.proxyPoolService.getNextProxy();

      try {
        this.logger.log(
          `Scrape attempt ${attempt}/${this.maxRetries}. Platform: ${platform}. Mode: ${
            proxyUrl ? 'proxy' : 'direct'
          }`,
        );

        const html = await this.scrapeWithPlaywright(url, platform, proxyUrl);

        if (!html || html.trim().length < 500) {
          throw new BadGatewayException(
            'Scraped HTML is empty or too small. Page may be blocked.',
          );
        }

        return html;
      } catch (error) {
        lastError = error;

        this.logger.warn(
          `Scrape attempt ${attempt} failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );

        if (proxyUrl) {
          this.proxyPoolService.markProxyFailed(proxyUrl);
        }
      }
    }

    this.logger.error('All scrape attempts failed.', lastError);

    throw new ServiceUnavailableException(
      'Unable to scrape product page after multiple attempts.',
    );
  }

  private async scrapeWithPlaywright(
    url: string,
    platform: Exclude<Platform, 'UNKNOWN'>,
    proxyUrl: string | null,
  ): Promise<string> {
    let browser: Browser | null = null;
    let context: BrowserContext | null = null;

    try {
      browser = await chromium.launch({
        headless: this.headless,
        proxy: proxyUrl ? this.toPlaywrightProxy(proxyUrl) : undefined,
        args: [
          '--disable-blink-features=AutomationControlled',
          '--no-sandbox',
          '--disable-dev-shm-usage',
        ],
      });

      context = await browser.newContext({
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        viewport: {
          width: 1366,
          height: 768,
        },
        locale: 'en-IN',
        extraHTTPHeaders: {
          'Accept-Language': 'en-IN,en;q=0.9',
          Accept:
            'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        },
      });

      const page = await context.newPage();

      await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 45000,
      });

      if (platform === 'AMAZON') {
        await this.amazonPagePreparerService.prepare(page);
      }

      if (platform === 'FLIPKART') {
        await this.flipkartPagePreparerService.prepare(page);
      }

      if (platform === 'MEESHO') {
        await this.meeshoPagePreparerService.prepare(page);
      }

      const pageTitle = await page.title();
      this.logger.log(`Loaded page title: ${pageTitle}`);

      return await page.content();
    } catch (error) {
      throw new BadGatewayException(
        `Playwright failed to load page: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    } finally {
      try {
        if (context) {
          await context.close();
        }

        if (browser) {
          await browser.close();
        }
      } catch (closeError) {
        this.logger.warn(
          `Failed to close Playwright resources: ${
            closeError instanceof Error
              ? closeError.message
              : String(closeError)
          }`,
        );
      }
    }
  }

  private toPlaywrightProxy(proxyUrl: string) {
    const parsed = new URL(proxyUrl);

    return {
      server: `${parsed.protocol}//${parsed.hostname}:${parsed.port}`,
      username: parsed.username || undefined,
      password: parsed.password || undefined,
    };
  }
}
