import { Module } from '@nestjs/common';
import { ProxyPoolService } from './proxy-pool.service';

@Module({
  providers: [ProxyPoolService]
})
export class ProxyModule {}
