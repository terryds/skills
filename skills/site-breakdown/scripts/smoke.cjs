// Smoke test: node smoke.cjs <file.html> <screenshot.png>  → prints a JSON array of page errors (last line).
// Finds Playwright via PLAYWRIGHT_PATH or normal require; Chromium via CHROME_PATH or Playwright's default.
let pw;try{pw=require(process.env.PLAYWRIGHT_PATH||'playwright')}catch(e){console.log(JSON.stringify(['smoke: playwright not installed (npm i playwright && npx playwright install chromium)']));process.exit(0)}
(async()=>{const [file,shot]=process.argv.slice(2);
 const opts={args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']};if(process.env.CHROME_PATH)opts.executablePath=process.env.CHROME_PATH;
 const b=await pw.chromium.launch(opts);const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
 p.on('pageerror',e=>errs.push(String(e.message).slice(0,200)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
 await p.goto('file://'+require('path').resolve(file));await p.waitForTimeout(6000);if(shot)await p.screenshot({path:shot});
 console.log(JSON.stringify(errs.slice(0,5)));await b.close()})().catch(e=>{console.log(JSON.stringify(['smoke: '+String(e.message).slice(0,200)]));process.exit(0)});
