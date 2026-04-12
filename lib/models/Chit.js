import mongoose from 'mongoose';

const chitSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    chitValue: { type: Number, required: true },
    duration: { type: Number, required: true },
    monthlyContribution: { type: Number, required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Member' }],
    maxMembers: { type: Number, min: 1 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['active', 'inactive', 'completed'], default: 'active' },
  },
  { timestamps: true }
);

export default mongoose.models.Chit || mongoose.model('Chit', chitSchema);
