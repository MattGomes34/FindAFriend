import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'

export async function orgsRoutes(app: FastifyInstance) {
  // Cadastro de ORG
  app.post('/register', async (request, reply) => {
    const schema = z.object({
      name: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(6),
      address: z.string().min(1),
      city: z.string().min(1),
      state: z.string().min(2),
      whatsapp: z.string().min(8),
    })

    const result = schema.safeParse(request.body)

    if (!result.success) {
      return reply.status(400).send({ message: 'Dados inválidos.' })
    }

    const { name, email, password, address, city, state, whatsapp } = result.data

    const existingOrg = await prisma.org.findUnique({
      where: { email },
    })

    if (existingOrg) {
      return reply.status(409).send({
        message: 'E-mail já cadastrado.',
      })
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const org = await prisma.org.create({
      data: {
        name,
        email,
        passwordHash,
        address,
        city,
        state,
        whatsapp,
      },
    })

    return reply.status(201).send({
      id: org.id,
      name: org.name,
      email: org.email,
    })
  })

  // Login de ORG
  app.post('/login', async (request, reply) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    })

    const result = schema.safeParse(request.body)

    if (!result.success) {
      return reply.status(400).send({ message: 'Dados inválidos.' })
    }

    const { email, password } = result.data

    const org = await prisma.org.findUnique({
      where: { email },
    })

    if (!org) {
      return reply.status(401).send({
        message: 'E-mail ou senha incorretos.',
      })
    }

    const passwordMatches = await bcrypt.compare(
      password,
      org.passwordHash,
    )

    if (!passwordMatches) {
      return reply.status(401).send({
        message: 'E-mail ou senha incorretos.',
      })
    }

    const token = app.jwt.sign({
      sub: org.id,
    })

    return reply.send({
      token,
    })
  })
}