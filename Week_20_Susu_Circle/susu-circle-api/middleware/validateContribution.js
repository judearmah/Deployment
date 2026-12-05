import { Group } from '../models/Group.js'
import { Member } from '../models/Member.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { createHttpError } from '../utils/httpError.js'
import {
  parseObjectId,
  validateAmount,
  validateDate,
  validateName,
} from '../utils/validators.js'

/**
 * Validates the request body for recording a contribution:
 * checks group existence, amount > 0, valid date, and that the member exists in the group.
 */
export const validateContribution = asyncHandler(async (req, _res, next) => {
  const body = req.body ?? {}

  const groupId = parseObjectId(body.groupId)
  if (!groupId) {
    return next(createHttpError(400, 'groupId is required and must be a valid id.'))
  }

  const groupExists = await Group.exists({ _id: groupId })
  if (!groupExists) {
    return next(createHttpError(404, 'Group not found.'))
  }

  const amountCheck = validateAmount(body.amount)
  if (amountCheck.error) {
    return next(createHttpError(400, amountCheck.error))
  }

  const dateCheck = validateDate(body.date)
  if (dateCheck.error) {
    return next(createHttpError(400, dateCheck.error))
  }

  let member = null
  let memberId = null
  if (body.memberId !== undefined && body.memberId !== null) {
    memberId = parseObjectId(body.memberId)
    if (!memberId) {
      return next(createHttpError(400, 'memberId must be a valid id.'))
    }
    member = await Member.findById(memberId)
    if (!member) {
      return next(createHttpError(404, 'Member not found.'))
    }
    if (String(member.groupId) !== groupId) {
      return next(createHttpError(400, 'Member does not belong to the specified group.'))
    }
  }

  let memberName
  if (body.memberName !== undefined) {
    const nameCheck = validateName(body.memberName, 'Member name')
    if (nameCheck.error) {
      return next(createHttpError(400, nameCheck.error))
    }
    memberName = nameCheck.value
  } else if (member) {
    memberName = member.name
  } else {
    return next(createHttpError(400, 'Member name or memberId is required.'))
  }

  if (memberId === null) {
    const groupMembers = await Member.find({ groupId })
    const matched = groupMembers.find(
      (item) => item.name.toLowerCase() === memberName.toLowerCase(),
    )
    if (matched) memberId = matched._id
  }

  req.validatedContribution = {
    groupId,
    memberId,
    memberName,
    amount: amountCheck.value,
    date: dateCheck.value,
  }

  return next()
})
