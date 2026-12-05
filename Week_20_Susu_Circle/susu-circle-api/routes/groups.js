import { Router } from 'express'
import {
  createGroup,
  deleteGroup,
  getGroup,
  listGroupContributions,
  listGroups,
  listMyGroups,
  updateGroup,
} from '../controllers/groupsController.js'
import { findGroup } from '../middleware/findGroup.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { checkOwner } from '../middleware/requireGroupOwner.js'
import { validateGroup, validateGroupUpdate } from '../middleware/validateGroup.js'

const router = Router()

router.get('/', listGroups)
router.get('/mine', requireAuth, listMyGroups)
router.get('/:id', findGroup, getGroup)
router.get('/:id/contributions', findGroup, listGroupContributions)
router.post('/', requireAuth, validateGroup, createGroup)
router.patch('/:id', requireAuth, findGroup, checkOwner, validateGroupUpdate, updateGroup)
router.delete('/:id', requireAuth, findGroup, checkOwner, deleteGroup)

export default router
