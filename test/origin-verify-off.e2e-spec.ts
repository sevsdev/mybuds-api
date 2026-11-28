import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { bootApp } from './support/boot-app.js';
import { ProbeController } from './support/probe.controller.js';

// Guards: local development breaking. The Vite dev proxy doesn't send the edge
// header, so with no ORIGIN_VERIFY_SECRET configured the check must be off.
describe('Origin verification (e2e), no secret configured as in development', () => {
  let app: INestApplication<App>;
  beforeAll(async () => {
    app = await bootApp({ controllers: [ProbeController] });
  });
  afterAll(() => app.close());

  it('lets a request without the header through', () => {
    return request(app.getHttpServer()).get('/api/v1/probe').expect(200);
  });
});
