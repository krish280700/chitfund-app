import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    chit: { type: mongoose.Schema.Types.ObjectId, ref: 'Chit', required: true },
    member: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
    month: { type: Number, required: true },
    year: { type: Number, required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['paid', 'pending'], default: 'pending' },
    paidOn: { type: Date },
    paymentMethod: {
      type: String,
      enum: ['upi', 'cash', 'bank_transfer', 'cheque'],
      required: function () { return this.status === 'paid'; },
    },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String },
  },
  { timestamps: true }
);

paymentSchema.index({ chit: 1, member: 1, month: 1, year: 1 }, { unique: true });

export default mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
