import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { loadConfig } from './config.js'
import { getAdminAuth } from './lib/firebaseAdmin.js'
import { createPusher } from './lib/pusher.js'
import { startMessageStream } from './changeStream.js'

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
})

let server
let broadcaster
let shutdownPromise

function shutdown(exitCode = 0) {
  if (exitCode) process.exitCode = exitCode
  if (shutdownPromise) return shutdownPromise

  shutdownPromise = (async () => {
    try {
      if (server) {
        await new Promise((resolve, reject) => {
          server.close((error) => {
            if (error) reject(error)
            else resolve()
          })
        })
      }
    } finally {
      try {
        await broadcaster?.close()
      } finally {
        await mongoose.disconnect()
      }
    }
  })()

  return shutdownPromise
}

function requestShutdown(exitCode) {
  void shutdown(exitCode).catch(() => {
    console.error('Shutdown failed.')
    process.exitCode = 1
  })
}

async function main() {
  const { port, mongodbUri } = loadConfig()

  getAdminAuth()
  const pusher = createPusher()

  await mongoose.connect(mongodbUri, {
    serverSelectionTimeoutMS: 5000,
  })

  const topology = await mongoose.connection.db.admin().command({ hello: 1 })

  if (!topology.setName && topology.msg !== 'isdbgrid') {
    throw new Error('Change Streams require a replica set or sharded cluster.')
  }

  broadcaster = await startMessageStream({
    pusher,
    onFatal() {
      console.error('Real-time broadcaster stopped. Restart the server.')
      requestShutdown(1)
    },
  })

  if (shutdownPromise) {
    await broadcaster.close()
    return
  }

  await new Promise((resolve, reject) => {
    server = createApp().listen(port)
    server.once('listening', resolve)
    server.once('error', reject)
  })

  console.log(`API listening on http://localhost:${port}`)
  console.log('Message Change Stream active.')
}

process.once('SIGINT', () => requestShutdown(0))
process.once('SIGTERM', () => requestShutdown(0))

main().catch(() => {
  console.error(
    'Server startup failed. Check MongoDB topology, Firebase Admin, Pusher, and port configuration.',
  )
  requestShutdown(1)
})
