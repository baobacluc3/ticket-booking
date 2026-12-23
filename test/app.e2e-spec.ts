import { TestApp } from './test-app';

describe('AppController (e2e)', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await TestApp.start();
  }, 120_000);

  afterAll(async () => {
    await app?.stop();
  });

  it('/ (GET)', async () => {
    const response = await fetch(app.url);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('Hello World!');
  });
});
