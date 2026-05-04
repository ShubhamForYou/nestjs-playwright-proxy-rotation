export type Platform = 'AMAZON' | 'FLIPKART' | 'MEESHO' | 'UNKNOWN';

export function detectPlatform(url: string): Platform {
  try {
    const parsedUrl = new URL(url);
    const hostname = parsedUrl.hostname.toLowerCase();

    if (hostname.includes('amazon.')) {
      return 'AMAZON';
    }

    if (hostname.includes('flipkart.')) {
      return 'FLIPKART';
    }

    if (hostname.includes('meesho.')) {
      return 'MEESHO';
    }

    return 'UNKNOWN';
  } catch {
    return 'UNKNOWN';
  }
}
