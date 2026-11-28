import type { INestApplication, Type } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';

/**
 * Boots the real AppModule with the production HTTP settings (configureApp).
 * `controllers` adds test-only routes; `customize` overrides providers.
 */
export async function bootApp({
  controllers = [],
  customize = (builder) => builder,
}: {
  controllers?: Type[];
  customize?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
} = {}): Promise<INestApplication<App>> {
  const moduleRef = await customize(
    Test.createTestingModule({ imports: [AppModule], controllers }),
  ).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({
    logger: false,
  });
  configureApp(app);
  return app.init();
}
