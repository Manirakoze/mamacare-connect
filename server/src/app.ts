import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './lib/env.js'
import { errorHandler } from './middleware/error-handler.js'
import { notFoundHandler } from './middleware/not-found.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { adminHelperRouter, adminMarketplaceRouter } from './routes/admin-marketplace.routes.js'
import { marketplaceRouter } from './routes/marketplace.routes.js'
import { bookingRouter } from './routes/booking.routes.js'
import { helperRouter } from './routes/helper.routes.js'
import { serviceRouter } from './routes/service.routes.js'
import { adminBookingRouter } from './routes/admin-booking.routes.js'
import { messageRouter } from './routes/message.routes.js'
import { notificationRouter } from './routes/notification.routes.js'
import { incidentRouter } from './routes/incident.routes.js'
import { reviewRouter } from './routes/review.routes.js'
import { adminReviewRouter } from './routes/admin-review.routes.js'
import { adminIncidentRouter } from './routes/admin-incident.routes.js'
import { adminDisputeRouter } from './routes/admin-dispute.routes.js'
import { disputeRouter } from './routes/dispute.routes.js'

export const app = express()

app.disable('x-powered-by')
app.use(helmet())
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
)
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'))

app.get('/api', (_req, res) => {
  res.status(200).json({
    message: 'MamaCare Connect API is running.',
  })
})

app.get('/api/health', (_request, response) => {
  response.status(200).json({
    success: true,
    message: 'MamaCare Connect API is running',
    timestamp: new Date().toISOString(),
  })
})
app.use('/api/auth', authRouter)
app.use('/api/marketplace', marketplaceRouter)
app.use('/api/bookings', bookingRouter)
app.use('/api/admin/marketplace', adminMarketplaceRouter)
app.use('/api/admin/bookings', adminBookingRouter)
app.use('/api/admin/reviews', adminReviewRouter)
app.use('/api/admin/incidents', adminIncidentRouter)
app.use('/api/admin/disputes', adminDisputeRouter)
app.use('/api/disputes', disputeRouter)
app.use('/api/admin', adminHelperRouter)
app.use('/api/helpers', helperRouter)
app.use('/api/services', serviceRouter)
app.use('/api/messages', messageRouter)
app.use('/api/notifications', notificationRouter)
app.use('/api/incidents', incidentRouter)
app.use('/api/reviews', reviewRouter)
app.use(notFoundHandler)
app.use(errorHandler)
