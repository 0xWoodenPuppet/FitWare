import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IMember extends Document {
  gymId: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  email: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth?: Date;
  address?: string;
  emergencyContact?: string;
  joinDate: Date;
  status: 'active' | 'expiring' | 'expired' | 'lapsed';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MemberSchema = new Schema<IMember>(
  {
    gymId: {
      type: Schema.Types.ObjectId,
      ref: 'Gym',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Member name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      default: 'male',
    },
    dateOfBirth: {
      type: Date,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    emergencyContact: {
      type: String,
      trim: true,
      default: '',
    },
    joinDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['active', 'expiring', 'expired', 'lapsed'],
      default: 'active',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

// Index for search
MemberSchema.index({ name: 'text', phone: 'text', email: 'text' });
MemberSchema.index({ gymId: 1, status: 1 });

const Member: Model<IMember> =
  mongoose.models.Member || mongoose.model<IMember>('Member', MemberSchema);
export default Member;
