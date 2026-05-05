import { Injectable, Logger } from '@nestjs/common';
import { Page } from 'playwright';

@Injectable()
export class MeeshoPagePreparerService {
  private readonly logger = new Logger(MeeshoPagePreparerService.name);

  async prepare(page: Page): Promise<void> {
    try {
      await page.waitForLoadState('domcontentloaded');

      await page.waitForTimeout(3000);

      if (await this.isBlockedPage(page)) {
        throw new Error(
          'Meesho blocked direct Playwright request. Try again with proxy enabled.',
        );
      }

      await this.scrollTextIntoView(page, 'Product Details');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'Sold By');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'Ratings');
      await page.waitForTimeout(1000);

      await page.mouse.wheel(0, 1200);
      await page.waitForTimeout(1000);

      await page.mouse.wheel(0, 1200);
      await page.waitForTimeout(1000);

      await page.mouse.wheel(0, -1800);
      await page.waitForTimeout(1000);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (message.includes('Meesho blocked')) {
        throw error;
      }

      this.logger.warn(`Meesho page preparation failed softly: ${message}`);
    }
  }

  private async isBlockedPage(page: Page): Promise<boolean> {
    try {
      const title = await page.title();
      const bodyText = await page.locator('body').innerText({ timeout: 5000 });
      const url = page.url();

      return (
        title.toLowerCase().includes('access denied') ||
        bodyText.includes('Access Denied') ||
        bodyText.includes("You don't have permission") ||
        bodyText.includes('permission to access') ||
        bodyText.includes('errors.edgesuite.net') ||
        url.includes('errors.edgesuite.net')
      );
    } catch {
      return false;
    }
  }

  private async scrollTextIntoView(page: Page, text: string): Promise<void> {
    try {
      const element = page.getByText(text, { exact: false }).first();

      if (await element.count()) {
        await element.scrollIntoViewIfNeeded({ timeout: 5000 });
      }
    } catch {
      this.logger.warn(`Could not scroll Meesho text into view: ${text}`);
    }
  }
}