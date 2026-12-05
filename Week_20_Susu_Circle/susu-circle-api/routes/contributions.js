import { Router } from 'express'
import {
  createContribution,
  deleteContribution,
  listContributions,
} from '../controllers/contributionsController.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { validateContribution } from '../middleware/validateContribution.js'

const router = Router()

router.get('/', listContributions)
router.post('/', requireAuth, validateContribution, createContribution)
router.delete('/:id', requireAuth, deleteContribution)

export default router
