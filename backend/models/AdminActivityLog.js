import mongoose from 'mongoose';

const adminActivityLogSchema = new mongoose.Schema(
  {
    adminUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    actorEmail: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, default: 'System' },
    entityId: { type: String, default: '' },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('AdminActivityLog', adminActivityLogSchema);
