import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IGym extends Document {
  name: string;
  ownerId: mongoose.Types.ObjectId;
  address: string;
  phone: string;
  createdAt: Date;
  updatedAt: Date;
}

const GymSchema = new Schema<IGym>(
  {
    name: {
      type: String,
      required: [true, 'Gym name is required'],
      trim: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

const Gym: Model<IGym> = mongoose.models.Gym || mongoose.model<IGym>('Gym', GymSchema);
export default Gym;
