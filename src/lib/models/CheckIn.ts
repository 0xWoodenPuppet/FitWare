import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICheckIn extends Document {
  memberId: mongoose.Types.ObjectId;
  gymId: mongoose.Types.ObjectId;
  checkInAt: Date;
  checkOutAt?: Date;
  createdAt: Date;
}

const CheckInSchema = new Schema<ICheckIn>(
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
    checkInAt: {
      type: Date,
      default: Date.now,
    },
    checkOutAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

CheckInSchema.index({ gymId: 1, checkInAt: -1 });
CheckInSchema.index({ memberId: 1, checkInAt: -1 });

const CheckIn: Model<ICheckIn> =
  mongoose.models.CheckIn || mongoose.model<ICheckIn>('CheckIn', CheckInSchema);
export default CheckIn;
