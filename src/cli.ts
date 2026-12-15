#!/usr/bin/env node
import { runCommand } from "./command.js"

async function readPiped(): Promise<Uint8Array | null> {
  if (process.stdin.isTTY) return null
  const chunks: Uint8Array[] = []
  for await (const chunk of process.stdin) chunks.push(chunk as Uint8Array)
  return Buffer.concat(chunks)
}

// "ap-style-checker release.txt | head" closes the pipe early, and that is fine.
process.stdout.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EPIPE") process.exit(0)
  throw error
})

process.exitCode = await runCommand(process.argv.slice(2), {
  readPiped,
  out: (text) => void process.stdout.write(text),
  err: (text) => void process.stderr.write(text),
})
