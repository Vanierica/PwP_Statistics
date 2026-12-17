import express from 'express'
import { createApi } from './api.js'

const app = express()
app.use('/api', createApi())
app.use(express.static('dist'))
app.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => {
  console.log('Pauper with Purpose läuft auf Port', process.env.PORT || 3000)
})
