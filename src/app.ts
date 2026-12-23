import fastify from 'fastify'
import fastifyJwt from '@fastify/jwt'
import { orgsRoutes } from './routes/orgs.js'
import { petsRoutes } from './routes/pets.js'

export const app = fastify({
  logger: true,
})

app.register(fastifyJwt, {
  secret: process.env.JWT_SECRET || 'findafriend-secret-temporario',
})

app.decorate('authenticate', async (request, reply) => {
  try {
    await request.jwtVerify()
  } catch {
    reply.status(401).send({
      message: 'Não autorizado.',
    })
  }
})

app.register(orgsRoutes, { prefix: '/orgs' })
app.register(petsRoutes, { prefix: '/pets' })

app.get('/', async () => ({
  message: 'FindAFriend API está funcionando!',
}))