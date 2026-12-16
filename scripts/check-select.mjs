import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

function check(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || ['node_modules', 'dist', 'coverage'].includes(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) check(path)
    else if (/\.(?:[cm]?[jt]sx?|html?)$/i.test(path)) {
      const source = readFileSync(path, 'utf8')
      if (/<select(?=[\s/>])|(?:createElement|jsx|jsxs)\(\s*['"`]select['"`]/i.test(source)) {
        console.error(path + ': native selects are prohibited. Use the shared Dropdown component.')
        process.exitCode = 1
      }
    }
  }
}
check('.')
