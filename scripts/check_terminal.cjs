const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8765/';
  await page.goto(base);
  const input = page.locator('#terminalInput');
  const output = page.locator('#terminalOutput');
  async function command(value) { await input.fill(value); await input.press('Enter'); }
  await input.fill('project');
  await page.locator('[data-completion="projects"]').click();
  assert.equal(await input.inputValue(), 'projects ');
  await input.fill('');
  const composerBefore = await page.locator('#terminalForm').boundingBox();
  await command('help');
  assert(await output.getByText('Commandes disponibles', { exact: true }).isVisible());
  const composerAfter = await page.locator('#terminalForm').boundingBox();
  assert.equal(composerBefore.y, composerAfter.y, 'Long output must not move the composer');
  await page.locator('#terminalThemeToggle').click();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  await page.locator('#terminalThemeToggle').click();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await command('projects');
  assert.equal(await output.locator('.terminal-project-list a').count(), 6);
  await input.fill('pro'); await input.press('Tab'); assert.equal(await input.inputValue(), 'pro');
  await input.press('Tab'); assert(!(await input.evaluate(e => e === document.activeElement)));
  await input.fill('project'); await input.press('Tab'); assert.equal(await input.inputValue(), 'projects ');
  await input.fill('open iron'); await input.press('Tab'); assert.equal(await input.inputValue(), 'open ironaudit ');
  await input.fill('brouillon'); await input.press('ArrowUp'); assert.equal(await input.inputValue(), 'projects');
  await input.press('ArrowDown'); assert.equal(await input.inputValue(), 'brouillon');
  await command('commande-inconnue'); assert((await output.innerText()).includes('Commande inconnue'));
  await command('echo <img src=x onerror=alert(1)>');
  assert((await output.innerText()).includes('<img src=x onerror=alert(1)>'));
  assert.equal(await output.locator('img').count(), 0);
  await command('theme light'); assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  await command('theme dark'); assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await command('cv'); assert(await output.locator('a[download]').isVisible());
  await command('contact'); assert(await page.locator('#contact h2').evaluate(e => e === document.activeElement));
  await command('clear'); assert.equal(await output.locator(':scope > *').count(), 0);
  await command('projects'); await page.locator('#terminalClear').click();
  assert.equal(await output.locator(':scope > *').count(), 0);
  await command('open ironaudit'); await page.waitForURL('**/projet/ironaudit/index.html');
  assert.equal(await page.locator('h1').innerText(), 'IronAudit');
  for (const width of [320,390,768,1440,1920]) {
    await page.setViewportSize({ width, height: 900 }); await page.goto(base); await page.evaluate(() => document.fonts.ready);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Terminal overflow ${width}`);
    await page.locator('[data-command=projects]').click(); assert.equal(await output.locator('.terminal-project-list a').count(), 6);
    await command('help');
    assert(await input.isVisible());
    const composer = await page.locator('#terminalForm').boundingBox();
    const consoleBox = await page.locator('.terminal-window').boundingBox();
    assert(composer.y >= consoleBox.y && composer.y + composer.height <= consoleBox.y + consoleBox.height, `Composer inside terminal at ${width}px`);
    if (width === 390 || width === 1440) {
      await command('clear'); await command('whoami');
      await page.screenshot({ path: `/tmp/terminal-${width}.png` });
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS: suggestions, fixed composer, toolbar, help, projects, completion, history/draft, safe text output, themes, PDF, contact focus, clear, open navigation, 5 widths.');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
