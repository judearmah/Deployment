import { Router } from 'express'
import {
  createMember,
  deleteMember,
  listMembers,
  updateMember,
} from '../controllers/membersController.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.get('/', listMembers)
router.post('/', requireAuth, createMember)
router.patch('/:id', requireAuth, updateMember)
router.delete('/:id', requireAuth, deleteMember)

export default router
