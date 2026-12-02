import { Controller, Get } from '@nestjs/common';

/** A test-only route with no exemptions, standing in for every future endpoint. */
@Controller('probe')
export class ProbeController {
  @Get()
  get() {
    return { reached: true };
  }
}
