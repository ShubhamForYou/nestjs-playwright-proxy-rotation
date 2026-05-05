const { chromium, devices } = require('playwright');

async function main() {
  const browser = await chromium.launch({
    headless: false,
    channel: 'chrome',
    proxy: {
      server: 'http://23.229.19.94:8689',
      username: 'vkhlaeqc',
      password: 'r0jx703gqkkw',
    },
  });

  const context = await browser.newContext({
    ...devices['Pixel 7'],
    locale: 'en-IN',
  });

  const page = await context.newPage();

  try {
    await page.goto(
      'https://www.meesho.com/realme-c83-6gb-128gb-blooming-purple-5g-smartphone/p/dnchq5',
      {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      },
    );

    await page.waitForTimeout(5000);

    console.log('TITLE:', await page.title());
    console.log('URL:', page.url());

    await page.screenshot({
      path: 'meesho-proxy-test.png',
      fullPage: true,
    });

    console.log('Screenshot saved: meesho-proxy-test.png');
  } catch (error) {
    console.error('FAILED:', error.message);
  }

  // Keep browser open for manual inspection
  await page.waitForTimeout(30000);
  await browser.close();
}

main();
