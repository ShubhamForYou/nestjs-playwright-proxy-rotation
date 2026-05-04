import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type ProxyState = {
  url: string;
  failedUntil: number | null;
  failureCount: number;
};

@Injectable()
export class ProxyPoolService {
  private readonly logger = new Logger(ProxyPoolService.name);
  private readonly proxies: ProxyState[];
  private readonly proxyEnabled: boolean;
  private readonly cooldownMs: number;
  private currentIndex = 0;

  constructor(private readonly configService: ConfigService) {
    this.proxyEnabled =
      this.configService.get<string>('PROXY_ENABLED', 'false') === 'true';

    this.cooldownMs = Number(
      this.configService.get<string>('PROXY_COOLDOWN_MS', '300000'),
    );

    const rawProxyList = this.configService.get<string>('PROXY_LIST', '');

    this.proxies = rawProxyList
      .split(',')
      .map((proxy) => proxy.trim())
      .filter(Boolean)
      .map((url) => ({
        url,
        failedUntil: null,
        failureCount: 0,
      }));

    if (!this.proxyEnabled) {
      this.logger.log('Proxy mode disabled. Scraper will use direct mode.');
      return;
    }

    if (this.proxies.length === 0) {
      this.logger.warn(
        'Proxy mode is enabled but PROXY_LIST is empty. Falling back to direct mode.',
      );
      return;
    }

    this.logger.log(`Proxy pool initialized with ${this.proxies.length} proxy/proxies.`);
  }

  getNextProxy(): string | null {
    try {
      if (!this.proxyEnabled || this.proxies.length === 0) {
        return null;
      }

      const now = Date.now();

      for (let attempt = 0; attempt < this.proxies.length; attempt++) {
        const proxy = this.proxies[this.currentIndex];

        this.currentIndex = (this.currentIndex + 1) % this.proxies.length;

        const isHealthy =
          proxy.failedUntil === null || proxy.failedUntil <= now;

        if (isHealthy) {
          if (proxy.failedUntil !== null && proxy.failedUntil <= now) {
            proxy.failedUntil = null;
          }

          return proxy.url;
        }
      }

      this.logger.warn(
        'No healthy proxy available. Falling back to direct mode for this attempt.',
      );

      return null;
    } catch (error) {
      this.logger.error('Failed to select proxy. Falling back to direct mode.', error);
      return null;
    }
  }

  markProxyFailed(proxyUrl: string | null): void {
    try {
      if (!proxyUrl) {
        return;
      }

      const proxy = this.proxies.find((item) => item.url === proxyUrl);

      if (!proxy) {
        return;
      }

      proxy.failureCount += 1;
      proxy.failedUntil = Date.now() + this.cooldownMs;

      this.logger.warn(
        `Proxy marked failed: ${proxyUrl}. Cooldown: ${this.cooldownMs}ms`,
      );
    } catch (error) {
      this.logger.error(`Failed to mark proxy as failed: ${proxyUrl}`, error);
    }
  }

  getProxyStats() {
    const now = Date.now();

    return {
      enabled: this.proxyEnabled,
      totalProxies: this.proxies.length,
      cooldownMs: this.cooldownMs,
      proxies: this.proxies.map((proxy) => ({
        url: this.maskProxyUrl(proxy.url),
        failureCount: proxy.failureCount,
        healthy: proxy.failedUntil === null || proxy.failedUntil <= now,
        failedUntil: proxy.failedUntil
          ? new Date(proxy.failedUntil).toISOString()
          : null,
      })),
    };
  }

  private maskProxyUrl(proxyUrl: string): string {
    try {
      const parsed = new URL(proxyUrl);

      if (parsed.username || parsed.password) {
        parsed.username = '***';
        parsed.password = '***';
      }

      return parsed.toString();
    } catch {
      return 'INVALID_PROXY_URL';
    }
  }
}