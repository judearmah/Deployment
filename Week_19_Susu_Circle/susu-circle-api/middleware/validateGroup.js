import { createHttpError } from '../utils/httpError.js'
import {
  validateAmount,
  validateDate,
  validateFrequency,
  validateName,
} from '../utils/validators.js'

/**
 * Validates the request body for creating a Susu group and attaches `req.validatedGroup`.
 */
export function validateGroup(req, _res, next) {
  const body = req.body ?? {}

  const nameCheck = validateName(body.name, 'Group name')
  if (nameCheck.error) return next(createHttpError(400, nameCheck.error))

  const amountCheck = validateAmount(body.amount)
  if (amountCheck.error) return next(createHttpError(400, amountCheck.error))

  const frequencyCheck = validateFrequency(body.frequency)
  if (frequencyCheck.error) return next(createHttpError(400, frequencyCheck.error))

  const dateCheck = validateDate(body.startDate)
  if (dateCheck.error) return next(createHttpError(400, dateCheck.error))

  req.validatedGroup = {
    name: nameCheck.value,
    amount: amountCheck.value,
    frequency: frequencyCheck.value,
    startDate: dateCheck.value,
  }

  return next()
}

/**
 * Validates a partial or full update body for PATCH /groups/:id and attaches `req.validatedGroupUpdate`.
 */
export function validateGroupUpdate(req, _res, next) {
  const body = req.body ?? {}
  const updates = {}

  if (body.name !== undefined) {
    const nameCheck = validateName(body.name, 'Group name')
    if (nameCheck.error) return next(createHttpError(400, nameCheck.error))
    updates.name = nameCheck.value
  }

  if (body.amount !== undefined) {
    const amountCheck = validateAmount(body.amount)
    if (amountCheck.error) return next(createHttpError(400, amountCheck.error))
    updates.amount = amountCheck.value
  }

  if (body.frequency !== undefined) {
    const frequencyCheck = validateFrequency(body.frequency)
    if (frequencyCheck.error) return next(createHttpError(400, frequencyCheck.error))
    updates.frequency = frequencyCheck.value
  }

  if (body.startDate !== undefined) {
    const dateCheck = validateDate(body.startDate)
    if (dateCheck.error) return next(createHttpError(400, dateCheck.error))
    updates.startDate = dateCheck.value
  }

  if (Object.keys(updates).length === 0) {
    return next(createHttpError(400, 'Provide at least one field to update.'))
  }

  req.validatedGroupUpdate = updates
  return next()
}
