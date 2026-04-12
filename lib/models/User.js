import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['super_admin', 'admin'], required: true },
    permissions: {
      type: [String],
      default: [],
      validate: {
        validator: (perms) =>
          perms.every((p) => ['create_chit', 'manage_members', 'record_payment'].includes(p)),
        message: 'Invalid permission value',
      },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model('User', userSchema);
