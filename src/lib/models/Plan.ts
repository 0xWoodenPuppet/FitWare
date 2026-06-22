import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IPlan extends Document {
  gymId: mongoose.Types.ObjectId;
  name: string;
  price: number;
  durationDays: number;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PlanSchema = new Schema<IPlan>(
  {
    gymId: {
      type: Schema.Types.ObjectId,
      ref: 'Gym',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Plan name is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: 0,
    },
    durationDays: {
      type: Number,
      required: [true, 'Duration is required'],
      min: 1,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

PlanSchema.index({ gymId: 1, isActive: 1 });

const Plan: Model<IPlan> = mongoose.models.Plan || mongoose.model<IPlan>('Plan', PlanSchema);
export default Plan;
