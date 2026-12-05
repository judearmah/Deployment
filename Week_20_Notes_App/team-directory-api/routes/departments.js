import { Router } from 'express'
import { getAllDepartments, getDepartmentPeople } from '../controllers/departmentsController.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.get('/', requireAuth, getAllDepartments)
router.get('/:id/people', requireAuth, getDepartmentPeople)

export default router
