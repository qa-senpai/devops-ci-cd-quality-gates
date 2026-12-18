import type { APIRequestContext } from '@playwright/test';

export class CalculatorApi {
  constructor(private readonly request: APIRequestContext) {}

  calculate(data: Record<string, unknown> | string) {
    return this.request.post('/api/calculate', {
      headers: { 'Content-Type': 'application/json' },
      // Send malformed JSON verbatim, bypassing Playwright's string serialization.
      data: typeof data === 'string' ? Buffer.from(data) : data,
    });
  }
}
