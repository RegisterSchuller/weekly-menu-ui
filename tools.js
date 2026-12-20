import { cpSync, readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { extname } from 'node:path'

const files = readdirSync('src')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
switch (process.argv[2]) {
  case 'check':
    for (const file of ['tools.js', ...['src', 'tests'].flatMap(dir =>
      readdirSync(dir).filter(name => name.endsWith('.js')).map(name => dir + '/' + name))]) {
      execFileSync(process.execPath, ['--check', file])
      if (/ +$/m.test(readFileSync(file, 'utf8'))) throw Error('Пробел в конце строки ' + file)
    }
    break
  case 'build':
    for (const file of ['index.html', 'style.css', 'app.js', 'menu.js']) {
      cpSync('src/' + file, 'dist/' + file)
    }
    break
  case 'serve':
    createServer((req, res) => {
      const file = req.url === '/' ? 'index.html' : req.url.slice(1)
      if (!files.includes(file)) return res.writeHead(404).end()
      res.setHeader('Content-Type', types[extname(file)] + '; charset=utf-8')
      res.end(readFileSync('src/' + file))
    }).listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'))
    break
  default: throw Error('Неизвестная команда')
}
