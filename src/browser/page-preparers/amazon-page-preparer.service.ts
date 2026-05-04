import { Injectable, Logger } from '@nestjs/common';
import { Page } from 'playwright';

@Injectable()
export class AmazonPagePreparerService {
  private readonly logger = new Logger(AmazonPagePreparerService.name);

  async prepare(page: Page): Promise<void> {
    try {
      await this.clickIfVisible(page, 'button:has-text("Continue shopping")');

      await page.waitForLoadState('domcontentloaded');

      if (await this.isBlockedPage(page)) {
        throw new Error(
          'Amazon blocked the request with 503/robot-check page.',
        );
      }

      await this.waitForSelectorSoftly(page, '#productTitle', 15000);

      await page.waitForTimeout(1500);

      await this.scrollSelectorIntoView(
        page,
        '#averageCustomerReviews_feature_div',
      );
      await page.waitForTimeout(800);

      await this.scrollSelectorIntoView(page, '#rightCol');
      await page.waitForTimeout(800);

      await this.scrollSelectorIntoView(page, '#availability');
      await page.waitForTimeout(800);

      await this.scrollSelectorIntoView(page, '#vsxoffers_feature_div');
      await page.waitForTimeout(1200);

      await this.scrollSelectorIntoView(page, '#twister-plus-dp-bg');
      await page.waitForTimeout(800);

      await this.scrollSelectorIntoView(page, '#feature-bullets');
      await page.waitForTimeout(1000);

      await this.scrollSelectorIntoView(page, '#poExpander');
      await page.waitForTimeout(1000);

      await this.scrollSelectorIntoView(page, '#productFactsDesktopExpander');
      await page.waitForTimeout(1000);

      await page.mouse.wheel(0, 1200);
      await page.waitForTimeout(1000);

      await page.mouse.wheel(0, -2500);
      await page.waitForTimeout(1000);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (message.includes('Amazon blocked')) {
        throw error;
      }

      this.logger.warn(`Amazon page preparation failed softly: ${message}`);
    }
  }

  private async isBlockedPage(page: Page): Promise<boolean> {
    try {
      const title = await page.title();
      const bodyText = await page.locator('body').innerText({ timeout: 5000 });

      return (
        title.includes('503') ||
        bodyText.includes("It's rush hour") ||
        bodyText.includes('Service Unavailable') ||
        bodyText.includes('Robot Check') ||
        bodyText.includes('Enter the characters you see below')
      );
    } catch {
      return false;
    }
  }

  private async clickIfVisible(page: Page, selector: string): Promise<void> {
    try {
      const element = page.locator(selector).first();

      if (await element.isVisible({ timeout: 5000 })) {
        await element.click();
        await page.waitForTimeout(1500);
      }
    } catch {
      // Optional Amazon blocker/button not visible. Safe to ignore.
    }
  }

  private async waitForSelectorSoftly(
    page: Page,
    selector: string,
    timeout: number,
  ): Promise<void> {
    try {
      await page.locator(selector).first().waitFor({
        state: 'visible',
        timeout,
      });
    } catch {
      this.logger.warn(`Selector not visible: ${selector}`);
    }
  }

  private async scrollSelectorIntoView(
    page: Page,
    selector: string,
  ): Promise<void> {
    try {
      const element = page.locator(selector).first();

      if (await element.count()) {
        await element.scrollIntoViewIfNeeded({
          timeout: 5000,
        });
      }
    } catch {
      this.logger.warn(`Could not scroll selector into view: ${selector}`);
    }
  }
}
