import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const isCi = process.env.GITHUB_ACTIONS === 'true' || process.env.CI === 'true'
const require = createRequire(import.meta.url)
// Run repo-pinned Bazelisk via Node so Windows does not depend on `.cmd` shell dispatch.
const bazelisk = require.resolve('@bazel/bazelisk/bazelisk.js')

function run(args) {
  const result = spawnSync(process.execPath, [bazelisk, ...args], {
    stdio: 'inherit',
    env: { ...process.env, BUILD_WORKSPACE_DIRECTORY: process.cwd() },
  })
  if (result.error) {
    console.error(result.error)
  }
  if (result.error || result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

function materializeGeneratedFiles() {
  const root = process.cwd()
  const generatedFiles = [
    ['app/rust-ffi/dist', 'app/rust-ffi/dist'],
    ['app/ydoc-shared/src/ast/generated/ast.ts', 'app/ydoc-shared/src/ast/generated/ast.ts'],
    [
      'app/gui/src/project-view/util/iconMetadata/iconName.ts',
      'app/gui/src/project-view/util/iconMetadata/iconName.ts',
    ],
    ['app/table-expression/src/generated/parser.terms.ts', 'app/table-expression/src/generated/parser.terms.ts'],
    ['app/table-expression/src/generated/parser.ts', 'app/table-expression/src/generated/parser.ts'],
  ]
  for (const [source, destination] of generatedFiles) {
    const sourcePath = path.join(root, 'bazel-bin', source)
    const destinationPath = path.join(root, destination)
    fs.mkdirSync(path.dirname(destinationPath), { recursive: true })
    fs.cpSync(sourcePath, destinationPath, { recursive: true, force: true })
    makeWritable(destinationPath)
  }
}

function makeWritable(target) {
  const stat = fs.statSync(target)
  fs.chmodSync(target, stat.isDirectory() ? 0o755 : 0o644)
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(target)) {
      makeWritable(path.join(target, entry))
    }
  }
}

if (isCi) {
  // [#14956] Windows CI has issues with stale tsconfig files, so we only generated untracked files on CI runners.
  // Additional check on Linux CI verifies that the state of committed tsconfigs matches the codebase,
  // see "check:tsconfigs" pnpm script.
  run(['build', '//:write_generated', '--verbose_failures'])
  materializeGeneratedFiles()
} else {
  run(['run', '//:write_all', '--verbose_failures'])
}
