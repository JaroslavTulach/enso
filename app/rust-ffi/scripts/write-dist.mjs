import fs from 'node:fs'
import path from 'node:path'

const packageDirectory = path.resolve(import.meta.dirname, '..')
const sourceDirectory = path.resolve(packageDirectory, '..', '..', 'bazel-bin', 'app', 'rust-ffi', 'dist')
const destinationDirectory = path.join(packageDirectory, 'dist')

fs.rmSync(destinationDirectory, { recursive: true, force: true })
fs.cpSync(sourceDirectory, destinationDirectory, { recursive: true })
