import mongoose from 'mongoose'

const contributionSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      default: null,
    },
    memberName: {
      type: String,
      required: [true, 'Member name is required.'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required and must be greater than 0.'],
      min: [0.01, 'Amount must be greater than 0.'],
    },
    date: {
      type: String,
      required: true,
      default: () => new Date().toISOString().slice(0, 10),
    },
  },
  { timestamps: true },
)

export const Contribution = mongoose.model('Contribution', contributionSchema)
