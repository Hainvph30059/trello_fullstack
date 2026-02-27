
import express from 'express'
import { StatusCodes } from 'http-status-codes'
import { boardRoutes } from '~/routes/v1/boardRoute'
import { columnRoutes } from '~/routes/v1/columnRoute'
import { cardRoutes } from '~/routes/v1/cardRoute'
import { UserRoute } from '~/routes/v1/userRoute'
import { invitationRoute } from './invitationRoute'

const Router = express.Router()

// Route for health check
Router.get('/status', (req, res, next) => {
  res.status(StatusCodes.OK).json({
    status: 'OK',
    message: 'API v1 is running'
  })
})

// Route for boards
Router.use('/boards', boardRoutes)
// Route for clomn
Router.use('/columns', columnRoutes)
// Route for card
Router.use('/cards', cardRoutes)

Router.use('/users', UserRoute)

Router.use('/invitations', invitationRoute)

export const API_V1 = Router