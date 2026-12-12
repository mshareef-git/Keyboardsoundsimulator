import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
for (let i = 0; i < 3; i++) {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    Math.random = () => 0.15;
  });
  const client = await page.context().newCDPSession(page);
  await client.send('Performance.enable');
  const metrics = async () =>
    Object.fromEntries((await client.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  page.on('pageerror', console.error);
  await page.goto(process.argv[2] || 'http://127.0.0.1:4321', { waitUntil: 'networkidle' });
  const before = await metrics();
  const bytes = await page.evaluate(() =>
    performance.getEntries().reduce((n, r) => n + (r.encodedBodySize || 0), 0),
  );
  await page.keyboard.type('the quick brown fox jumps over the lazy dog '.repeat(3), { delay: 45 });
  const after = await metrics();
  console.log({
    bytes,
    startCPU: before.TaskDuration,
    heap: before.JSHeapUsedSize,
    typingCPU: after.TaskDuration - before.TaskDuration,
    layout: after.LayoutCount - before.LayoutCount,
  });
  await page.close();
}
await browser.close();
