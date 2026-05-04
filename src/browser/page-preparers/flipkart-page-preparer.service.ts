import { Injectable, Logger } from '@nestjs/common';
import { Page } from 'playwright';

@Injectable()
export class FlipkartPagePreparerService {
  private readonly logger = new Logger(FlipkartPagePreparerService.name);

  async prepare(page: Page): Promise<void> {
    try {
      await page.waitForLoadState('domcontentloaded');

      await this.clickIfVisible(page, 'button:has-text("✕")');

      if (await this.isBlockedOrInvalidPage(page)) {
        throw new Error('Flipkart blocked or returned invalid page.');
      }

      await page.waitForTimeout(2000);

      await this.scrollTextIntoView(page, 'Key Highlights');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'Apply offers');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'Bank offers');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'Delivery');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'Seller');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'About Seller');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'Product highlights');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'Specifications');
      await page.waitForTimeout(1000);

      await this.scrollTextIntoView(page, 'Ratings');
      await page.waitForTimeout(1000);

      await page.mouse.wheel(0, 1200);
      await page.waitForTimeout(1000);

      await page.mouse.wheel(0, -2500);
      await page.waitForTimeout(1000);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (message.includes('Flipkart blocked')) {
        throw error;
      }

      this.logger.warn(`Flipkart page preparation failed softly: ${message}`);
    }
  }

  private async isBlockedOrInvalidPage(page: Page): Promise<boolean> {
    try {
      const title = await page.title();
      const bodyText = await page.locator('body').innerText({ timeout: 5000 });

      return (
        title.toLowerCase().includes('error') ||
        bodyText.includes('Something went wrong') ||
        bodyText.includes('Please try again') ||
        bodyText.includes('Access Denied')
      );
    } catch {
      return false;
    }
  }

  private async clickIfVisible(page: Page, selector: string): Promise<void> {
    try {
      const element = page.locator(selector).first();

      if (await element.isVisible({ timeout: 3000 })) {
        await element.click();
        await page.waitForTimeout(1000);
      }
    } catch {
      // Optional popup not visible. Safe to ignore.
    }
  }

  private async scrollTextIntoView(page: Page, text: string): Promise<void> {
    try {
      const element = page.getByText(text, { exact: false }).first();

      if (await element.count()) {
        await element.scrollIntoViewIfNeeded({ timeout: 5000 });
      }
    } catch {
      this.logger.warn(`Could not scroll text into view: ${text}`);
    }
  }
}
