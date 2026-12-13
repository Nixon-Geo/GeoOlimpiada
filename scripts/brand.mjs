// Run with CHROMIUM_PATH=/usr/bin/chromium node scripts/brand.mjs
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
const summit = `<path d="M0 174 80 98H119L178 36 286 148V172L178 69 127 126H87L0 197Z
M0 217 84 149H133L183 99 286 189V215L184 134 137 181H91L0 242Z
M71 238 107 207H141L177 174H203L288 238H252L201 206H181L145 238Z"/>
<circle cx="236" cy="30" r="30" fill="#a5f400"/>`
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 288 242" fill="#090909">${summit}</svg>`
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 384">
<rect width="384" height="384" rx="74" fill="#090909"/>
<g transform="translate(48 71)" fill="#a5f400">${summit}</g></svg>`
await writeFile('public/summit.svg',mark)
await writeFile('public/summit-dark.svg',mark.replace('#090909','#ffffff'))
await writeFile('public/icon.svg',icon)
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try {
  const page = await browser.newPage()
  for (const size of [192,512]) {
    await page.setViewportSize({width:size,height:size})
    await page.setContent('<style>body{margin:0}</style>'+icon)
    await page.screenshot({path:'public/icon-'+size+'.png',omitBackground:true})
  }
  const font = await readFile('node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff2')
  await page.setViewportSize({width:1200,height:630})
  await page.setContent(`<style>
  @font-face{font-family:Jakarta;src:url(data:font/woff2;base64,${font.toString('base64')})}
  body{margin:0;display:flex;justify-content:center;align-items:center;height:100vh;gap:32px;background:#fff;color:#090909;font:119px Jakarta;letter-spacing:-.055em}
  svg{width:205px}span{color:#00ab56}</style>${mark}<div><span>Geo</span>Olympiad</div>`)
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:'public/geo-olympiad.png'})
} finally { await browser.close() }
