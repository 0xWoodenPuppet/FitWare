import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IReminder extends Document {
  memberId: mongoose.Types.ObjectId;
  gymId: mongoose.Types.ObjectId;
  type: 'auto' | 'manual';
  channel: 'email' | 'call' | 'in_person';
  sentAt: Date;
  outcome: 'pending' | 'renewed' | 'ignored' | 'no_answer';
  notes?: string;
  sentBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ReminderSchema = new Schema<IReminder>(
  {
    memberId: {
      type: Schema.Types.ObjectId,
      ref: 'Member',
      required: true,
    },
    gymId: {
      type: Schema.Types.ObjectId,
      ref: 'Gym',
      required: true,
    },
    type: {
      type: String,
      enum: ['auto', 'manual'],
      required: true,
    },
    channel: {
      type: String,
      enum: ['email', 'call', 'in_person'],
      required: true,
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
    outcome: {
      type: String,
      enum: ['pending', 'renewed', 'ignored', 'no_answer'],
      default: 'pending',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    sentBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

ReminderSchema.index({ gymId: 1, sentAt: -1 });
ReminderSchema.index({ memberId: 1 });

const Reminder: Model<IReminder> =
  mongoose.models.Reminder || mongoose.model<IReminder>('Reminder', ReminderSchema);
export default Reminder;
