import 'dotenv/config'
import { app } from './app.js'
import { prisma } from './config/index.js'

const port = Number(process.env.PORT) || 5000

const server = app.listen(port, () => {
  console.log(`MamaCare Connect API running on port ${port}`)
})

const shutdown = (signal: string): void => {
  console.log(`${signal} received. Closing server.`)

  server.close(() => {
    void prisma.$disconnect().finally(() => {
      process.exit(0)
    })
  })
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
