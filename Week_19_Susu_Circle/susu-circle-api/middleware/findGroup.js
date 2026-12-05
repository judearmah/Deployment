import { Group } from '../models/Group.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { createHttpError } from '../utils/httpError.js'
import { parseObjectId } from '../utils/validators.js'

/**
 * Looks up a group by `:id` using Group.findById, attaching `req.group`.
 * Responds with 400 for a malformed ObjectId and 404 when no group is found.
 */
export const findGroup = asyncHandler(async (req, _res, next) => {
  const id = parseObjectId(req.params.id)
  if (!id) {
    return next(createHttpError(400, 'Invalid group id.'))
  }

  const group = await Group.findById(id)
    .populate('ownerId', 'name email')
    .populate('memberCount')
  if (!group) {
    return next(createHttpError(404, 'Group not found.'))
  }

  req.group = group
  return next()
})
