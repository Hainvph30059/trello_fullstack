import express from 'express'
import cors from 'cors'
import { corsOptions } from '~/config/cors'
import exitHook from 'async-exit-hook'
import { CONNECT_DB, CLOSE_DB } from '~/config/mongodb.js'
import { env } from '~/config/environment'
import { API_V1 } from '~/routes/v1'
import { errorHandlingMiddleware } from '~/middlewares/errorHandlingMiddleware.js'
import cookieParser from 'cookie-parser'
import socketIo from 'socket.io'
import http from 'http'
import { inviteUserToBoardSocket } from '~/sockets/inviteUserToBoardSocket'

const START_SERVER = () => {
  const app = express()
  // Fix cache from disk của express js
  app.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
  })
  // Cấu hình cookie parser
  app.use(cookieParser())
  app.use(cors(corsOptions))
  // Enable req.body json data
  app.use(express.json())
  // Use API v1
  app.use('/v1', API_V1)
  // Middleware xử lý lỗi tập trung
  app.use(errorHandlingMiddleware)
  // Tạo server mới bọc app của express để làm real time với socket.io
  const server = http.createServer(app)
  // khởi tạo biến IO với server và cors
  const io = socketIo(server, { cors: corsOptions })
  io.on('connection', (socket) => {
    inviteUserToBoardSocket(socket)
  })
  server.listen(env.APP_PORT, env.APP_HOST, () => {

    console.log(`Hello ${env.AUTHOR}, I am running at http://${env.APP_HOST}:${env.APP_PORT}/`)
  })

  exitHook(() => {
    console.log('4. Closing MongoDB connection...')
    CLOSE_DB()
    console.log('5. MongoDB connection closed')
  })
}

(async () => {
  try {
    console.log('1.Connecting to MongoDB...')
    await CONNECT_DB()
    console.log('2.Connected to MongoDB')
    START_SERVER()
  } catch (error) {
    console.error('Error connecting to MongoDB:', error)
    process.kill(process.pid, 'SIGINT')
  }
})()
