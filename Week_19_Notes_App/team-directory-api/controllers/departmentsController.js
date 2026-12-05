import mongoose from 'mongoose'
import Department from '../models/Department.js'
import Person from '../models/Person.js'

export async function getAllDepartments(req, res, next) {
  try {
    const departments = await Department.find().sort({ name: 1 })
    res.json(departments)
  } catch (err) {
    next(err)
  }
}

export async function getDepartmentPeople(req, res, next) {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ error: 'Department not found.' })
    }

    const department = await Department.findById(id)
    if (!department) {
      return res.status(404).json({ error: 'Department not found.' })
    }

    const people = await Person.find({ department: id })
      .populate('department', 'name')
      .sort({ name: 1 })

    res.json(people)
  } catch (err) {
    next(err)
  }
}
