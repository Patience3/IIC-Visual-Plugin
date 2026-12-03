import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const content = resolve(dist, 'content.js')

if (!existsSync(content)) {
  console.error('Extension build is missing dist/content.js')
  process.exit(1)
}

mkdirSync(dist, { recursive: true })
copyFileSync(resolve(root, 'src/background/background.js'), resolve(dist, 'background.js'))

const manifest = {
  manifest_version: 3,
  name: 'IIC Visual Access',
  version: '0.1.0',
  description: 'Visual access tools for the Intelligent and Inclusive Classroom. Company A.',
  action: {
    default_title: 'Open classroom access tools',
  },
  background: {
    service_worker: 'background.js',
  },
  permissions: ['storage', 'activeTab', 'scripting'],
  commands: {
    'toggle-toolbar': {
      suggested_key: {
        default: 'Alt+Shift+A',
      },
      description: 'Show or hide classroom access tools',
    },
  },
}

writeFileSync(resolve(dist, 'manifest.json'), JSON.stringify(manifest, null, 2))
console.log('Extension assembled in dist/')
