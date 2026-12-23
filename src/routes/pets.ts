import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'

export async function petsRoutes(app: FastifyInstance) {
  // Cadastro de pet (somente ORG autenticada)
  app.post('/', {
    onRequest: [app.authenticate],
  }, async (request, reply) => {
    const schema = z.object({
      name: z.string().min(1),
      description: z.string().min(1),
      age: z.enum(['PUPPY', 'ADULT', 'SENIOR']),
      size: z.enum(['SMALL', 'MEDIUM', 'LARGE']),
      energyLevel: z.number().int().min(1).max(5),
      independenceLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']),
      environment: z.string().min(1),
    })

    const result = schema.safeParse(request.body)

    if (!result.success) {
      return reply.status(400).send({ message: 'Dados inválidos.' })
    }

    const pet = await prisma.pet.create({
      data: {
        ...result.data,
        orgId: request.user.sub,
      },
    })

    return reply.status(201).send(pet)
  })

  // Listagem de pets disponíveis por cidade
  app.get('/', async (request, reply) => {
    const schema = z.object({
      city: z.string().min(1),
      age: z.enum(['PUPPY', 'ADULT', 'SENIOR']).optional(),
      size: z.enum(['SMALL', 'MEDIUM', 'LARGE']).optional(),
      energyLevel: z.coerce.number().int().min(1).max(5).optional(),
    })

    const result = schema.safeParse(request.query)

    if (!result.success) {
      return reply.status(400).send({
        message: 'Informe uma cidade válida.',
      })
    }

    const pets = await prisma.pet.findMany({
      where: {
        available: true,
        org: {
          city: {
            equals: result.data.city,
            mode: 'insensitive',
          },
        },
        age: result.data.age,
        size: result.data.size,
        energyLevel: result.data.energyLevel,
      },
      include: {
        org: {
          select: {
            name: true,
            whatsapp: true,
            city: true,
            state: true,
          },
        },
      },
    })

    return reply.send(pets)
  })

  // Detalhes de um pet
  app.get('/:id', async (request, reply) => {
    const schema = z.object({
      id: z.string().uuid(),
    })

    const result = schema.safeParse(request.params)

    if (!result.success) {
      return reply.status(400).send({ message: 'ID inválido.' })
    }

    const pet = await prisma.pet.findUnique({
      where: {
        id: result.data.id,
      },
      include: {
        org: {
          select: {
            name: true,
            whatsapp: true,
            city: true,
            state: true,
          },
        },
      },
    })

    if (!pet || !pet.available) {
      return reply.status(404).send({
        message: 'Pet não encontrado.',
      })
    }

    return reply.send(pet)
  })
}