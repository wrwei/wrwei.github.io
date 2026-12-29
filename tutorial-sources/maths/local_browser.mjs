// Route requests to the local build and block external origins during browser checks.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'

const require = createRequire(new URL('../calculus/tools/package.json', import.meta.url))
const puppeteer = require('puppeteer-core')

const executablePath = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium', '/usr/bin/google-chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(fs.existsSync)
assert(executablePath, 'Set CHROME_PATH to your Chromium executable')
export const origin = 'http://courses.test'

export function launch() {
  return puppeteer.launch({executablePath, args: ['--disable-background-networking']})
}

export async function localTab(browser, root, errors) {
  const tab = await browser.newPage()
  const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css',
    '.svg':'image/svg+xml', '.woff2':'font/woff2', '.png':'image/png', '.json':'application/json'}
  await tab.setRequestInterception(true)
  tab.on('pageerror', error => errors.push([tab.url(), String(error)]))
  tab.on('request', request => {
    const url = new URL(request.url())
    if (url.origin !== origin) return request.abort()
    const pathname = decodeURIComponent(url.pathname)
    const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''))
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      errors.push([tab.url(), 'missing asset', url.pathname])
      return request.respond({status:404})
    }
    return request.respond({status:200, contentType:types[path.extname(file)] || 'application/octet-stream',
                            body:fs.readFileSync(file)})
  })
  return tab
}
