import { chromium } from 'playwright-core';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ids = ['map','perceptron','bp','cnn','rnn','lstm','word2vec','seq2seq','atlas','optimizer','attention','position','objectives','scaling','rl','alignment','inference','moe','multimodal','decoding','reasoning','agent','memory','peft','evals','multiagent','tools','context','rag','planning','tracing','security','reliability','flywheel','patterns','cua','sandbox','protocols','hitl','benchmarks','failmodes','backend','posttrain','ragops','sysdesign','interview','training','serving','diffusion','frontier','data','ecosystem','gnn','rlalgo','safety','speech','video','mlbasics','trees','recsys','timeseries','moedeep','locallm','landscape','engines','localprojects','imagegen','videogen','vlm','dataeng','longctx','evalstats','tasks','debate','agenttrain','graphrag','deploy','privacy','codingagents','abtest','mmrag','jev','cuaground','cuaeval','distill','causal','orchestration','memframes'];
const browser = await chromium.launch({ executablePath: CHROME, args: ['--enable-unsafe-swiftshader','--use-angle=swiftshader','--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
for (const id of ids) {
  await page.goto('http://127.0.0.1:4173/#' + id, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1800);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await page.screenshot({ path: `shots/${id}.png`, timeout: 20000 });
      break;
    } catch (err) {
      if (attempt === 1) console.log('warn screenshot failed', id, err.message.split('\n')[0]);
      else await page.waitForTimeout(800);
    }
  }
  console.log('ok', id);
}
console.log('ERRORS:', errors.length ? errors.slice(0,10).join(' | ') : 'none');
await browser.close();
