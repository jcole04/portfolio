import { chromium } from 'playwright';
import fs from 'fs';

const only = (process.env.ONLY || '').split(',').filter(Boolean);
const allSites = [
  ['queuply', 'https://queuply.online/'],
  ['edge', 'https://edge.pixelboxmarketing.com/'],
  ['courtside', 'https://courtsidebysp.com/'],
  ['vayora', 'https://vayora.pixelboxmarketing.com/'],
  ['dialup', 'https://dialup.pixelboxmarketing.com/'],
  ['magnificent', 'https://magnificent.pixelboxmarketing.com/'],
  ['allianzhc', 'https://allianzhc.com/'],
];
const sites = only.length ? allSites.filter(([s]) => only.includes(s)) : allSites;

const killOverlays = async (page) => {
  await page.keyboard.press('Escape').catch(() => {});
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('body *')) {
      const s = getComputedStyle(el);
      if (s.position === 'fixed') {
        const r = el.getBoundingClientRect();
        if (r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9) el.remove();
      }
    }
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.classList.remove('modal-open', 'elementor-popup-modal-open');
  });
};

const reveal = `
  .elementor-invisible{visibility:visible!important;opacity:1!important}
  .animated,[data-aos],.wow,.reveal,.fade-in{opacity:1!important;transform:none!important;visibility:visible!important}
  *{scroll-behavior:auto!important}
`;

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
const log = [];
for (const [slug, url] of sites) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(7000);
    await killOverlays(page);
    await page.waitForTimeout(800);
    // hero / above the fold
    await page.screenshot({ path: `shots/${slug}.png` });
    // walk the page so lazy images + scroll animations load
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < Math.min(h, 12000); y += 600) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(250);
    }
    await page.addStyleTag({ content: reveal });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(2000);
    await killOverlays(page);
    await page.waitForTimeout(500);
    const full = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.screenshot({ path: `shots/${slug}-full.png`, fullPage: true, clip: { x: 0, y: 0, width: 1440, height: Math.min(full, 10000) } });
    log.push(`${slug} ok height=${full} title=${await page.title()}`);
  } catch (e) {
    log.push(`${slug} FAIL ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync('shots/log.txt', log.join('\n') + '\n');
console.log(log.join('\n'));
