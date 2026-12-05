import assert from 'node:assert/strict'
import test from 'node:test'
import mongoose from 'mongoose'
import { Contribution } from '../models/Contribution.js'
import { Group } from '../models/Group.js'
import { Member } from '../models/Member.js'
import { User } from '../models/User.js'
import { errorHandler } from '../middleware/errorHandler.js'
import { createApp } from '../server.js'
import { sanitizeText, sanitizeUrl } from '../utils/sanitizeLog.js'

const MONGO_URI = process.env.TEST_MONGO_URI || process.env.MONGO_URI
const hasLiveMongoUri =
  typeof MONGO_URI === 'string' &&
  MONGO_URI.trim().length > 0 &&
  !MONGO_URI.includes('<username>') &&
  !MONGO_URI.includes('<password>')

async function withServer(run) {
  const app = createApp()
  const server = await new Promise((resolve) => {
    const started = app.listen(0, '127.0.0.1', () => resolve(started))
  })
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`

  try {
    await run(baseUrl)
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
  }
}

async function request(baseUrl, path, options = {}) {
  const { headers, ...rest } = options
  const response = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: { 'Content-Type': 'application/json', ...(headers ?? {}) },
  })
  const text = await response.text()
  const data = text ? JSON.parse(text) : null
  return { status: response.status, headers: response.headers, data }
}

function authHeaders(token) {
  return { Authorization: `Bearer ${token}` }
}

test('health check (503 when disconnected), unknown route (404), and requireDb (503) guard', async () => {
  await withServer(async (baseUrl) => {
    const root = await request(baseUrl, '/')
    assert.equal(root.status, 200)
    assert.equal(root.data.status, 'ok')

    const health = await request(baseUrl, '/health')
    assert.equal(health.status, 503)
    assert.equal(health.data.status, 'degraded')
    assert.equal(health.data.database, 'disconnected')

    const unknown = await request(baseUrl, '/unknown-route')
    assert.equal(unknown.status, 404)

    for (const [method, path] of [
      ['GET', '/groups'],
      ['GET', '/members'],
      ['GET', '/contributions'],
      ['POST', '/auth/login'],
    ]) {
      const res = await request(baseUrl, path, {
        method,
        ...(method === 'GET' ? {} : { body: JSON.stringify({}) }),
      })
      assert.equal(res.status, 503, `${method} ${path} should return 503 when DB is disconnected`)
      assert.match(res.data.error, /temporarily unavailable/i)
    }
  })
})

test('errorHandler handles CastError, ValidationError, duplicate-key 11000, and production 500s', () => {
  function invokeErrorHandler(err) {
    let statusCode = 200
    let body = null
    const res = {
      status(code) {
        statusCode = code
        return this
      },
      json(payload) {
        body = payload
        return this
      },
    }
    const req = { method: 'GET', originalUrl: '/groups?token=supersecret' }
    errorHandler(err, req, res, () => {})
    return { statusCode, body }
  }

  const castRes = invokeErrorHandler({ name: 'CastError', path: 'id' })
  assert.equal(castRes.statusCode, 400)
  assert.equal(castRes.body.error, 'Invalid id.')

  const valRes = invokeErrorHandler({
    name: 'ValidationError',
    errors: { name: { message: 'Name is required.' } },
  })
  assert.equal(valRes.statusCode, 400)
  assert.equal(valRes.body.error, 'Name is required.')

  const dupRes = invokeErrorHandler({ code: 11000, keyValue: { email: 'a@b.com' } })
  assert.equal(dupRes.statusCode, 409)
  assert.equal(dupRes.body.error, 'A record with this email already exists.')

  const prevEnv = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    const prod500 = invokeErrorHandler(new Error('mongodb+srv://admin:secretpass@cluster.mongodb.net failed'))
    assert.equal(prod500.statusCode, 500)
    assert.equal(prod500.body.error, 'Something went wrong on our end. Please try again in a moment.')
  } finally {
    process.env.NODE_ENV = prevEnv
  }
})

test('sanitizeText and sanitizeUrl redact secrets, Bearer tokens, and MongoDB URIs', () => {
  assert.equal(
    sanitizeText('Failed mongodb+srv://user:p4ssw0rd@cluster0.mongodb.net/susu'),
    'Failed mongodb+srv://***:***@cluster0.mongodb.net/susu',
  )
  assert.equal(sanitizeText('Header Bearer eyJhbGciOiJIUzI1NiJ9.abc.xyz'), 'Header Bearer [REDACTED]')
  assert.equal(sanitizeUrl('/groups?search=kwesi&token=abc123'), '/groups?search=kwesi&token=%5BREDACTED%5D')
})

test(
  'full MongoDB CRUD, auth, ownership (403), 404 on missing ObjectId, and cascade delete',
  { skip: !hasLiveMongoUri && 'Set a real MONGO_URI (or TEST_MONGO_URI) in .env to run DB integration tests' },
  async () => {
    await mongoose.connect(MONGO_URI)
    const testSuffix = Date.now()
    const createdGroupIds = []
    const createdUserEmails = [`kwesi-${testSuffix}@example.com`, `akosua-${testSuffix}@example.com`]

    try {
      await withServer(async (baseUrl) => {
        const health = await request(baseUrl, '/health')
        assert.equal(health.status, 200)
        assert.equal(health.data.status, 'ok')
        assert.equal(health.data.database, 'connected')

        const reg1 = await request(baseUrl, '/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: 'Kwesi Boateng',
            email: createdUserEmails[0],
            password: 'secret123',
          }),
        })
        assert.equal(reg1.status, 201)
        assert.ok(reg1.data.token)
        assert.ok(reg1.data.user._id)
        assert.equal(reg1.data.user.passwordHash, undefined)

        const dup = await request(baseUrl, '/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: 'Kwesi Duplicate',
            email: createdUserEmails[0],
            password: 'password123',
          }),
        })
        assert.equal(dup.status, 409)

        const reg2 = await request(baseUrl, '/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: 'Akosua Owusu',
            email: createdUserEmails[1],
            password: 'password123',
          }),
        })
        assert.equal(reg2.status, 201)

        const createGroupRes = await request(baseUrl, '/groups', {
          method: 'POST',
          headers: authHeaders(reg1.data.token),
          body: JSON.stringify({
            name: 'Mongo Test Circle',
            amount: 200,
            frequency: 'monthly',
            startDate: '2026-12-01',
          }),
        })
        assert.equal(createGroupRes.status, 201)
        const groupId = createGroupRes.data._id
        assert.ok(groupId)
        createdGroupIds.push(groupId)

        const missingId = new mongoose.Types.ObjectId().toString()
        const notFoundGroup = await request(baseUrl, `/groups/${missingId}`)
        assert.equal(notFoundGroup.status, 404)

        const forbiddenPatch = await request(baseUrl, `/groups/${groupId}`, {
          method: 'PATCH',
          headers: authHeaders(reg2.data.token),
          body: JSON.stringify({ amount: 300 }),
        })
        assert.equal(forbiddenPatch.status, 403)

        const createMemberRes = await request(baseUrl, '/members', {
          method: 'POST',
          headers: authHeaders(reg1.data.token),
          body: JSON.stringify({ groupId, name: 'Ama Mensah', paid: false }),
        })
        assert.equal(createMemberRes.status, 201)
        const memberId = createMemberRes.data._id

        const createContribRes = await request(baseUrl, '/contributions', {
          method: 'POST',
          headers: authHeaders(reg1.data.token),
          body: JSON.stringify({ groupId, memberId, amount: 200, date: '2026-12-01' }),
        })
        assert.equal(createContribRes.status, 201)

        const listGroupsRes = await request(baseUrl, '/groups?search=Mongo&sort=-amount&page=1&limit=5')
        assert.equal(listGroupsRes.status, 200)
        assert.equal(listGroupsRes.data.page, 1)
        assert.equal(listGroupsRes.data.limit, 5)
        assert.ok(listGroupsRes.data.total >= 1)
        const listedGroup = listGroupsRes.data.groups.find((g) => g._id === groupId)
        assert.ok(listedGroup)
        assert.equal(listedGroup.ownerId.email, createdUserEmails[0])
        assert.equal(listedGroup.ownerId.passwordHash, undefined)
        assert.equal(listedGroup.memberCount, 1)

        const myGroupsRes = await request(baseUrl, '/groups/mine', {
          headers: authHeaders(reg2.data.token),
        })
        assert.equal(myGroupsRes.status, 200)
        assert.equal(myGroupsRes.data.groups.length, 0)

        const groupContribsRes = await request(baseUrl, `/groups/${groupId}/contributions`)
        assert.equal(groupContribsRes.status, 200)
        assert.equal(groupContribsRes.data.totalSaved, 200)
        assert.equal(groupContribsRes.data.contributions[0].memberId.name, 'Ama Mensah')

        const deleteGroupRes = await request(baseUrl, `/groups/${groupId}`, {
          method: 'DELETE',
          headers: authHeaders(reg1.data.token),
        })
        assert.equal(deleteGroupRes.status, 204)

        const remainingMembers = await Member.find({ groupId })
        const remainingContribs = await Contribution.find({ groupId })
        assert.equal(remainingMembers.length, 0)
        assert.equal(remainingContribs.length, 0)
      })
    } finally {
      await Group.deleteMany({ _id: { $in: createdGroupIds } })
      await Member.deleteMany({ groupId: { $in: createdGroupIds } })
      await Contribution.deleteMany({ groupId: { $in: createdGroupIds } })
      await User.deleteMany({ email: { $in: createdUserEmails } })
      await mongoose.disconnect()
    }
  },
)
