import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ICartItem {
  productId: Types.ObjectId | string;
  size: number;
  color: string;
  quantity: number;
}

export interface ICart extends Document {
  userId: Types.ObjectId | string;
  items: ICartItem[];
  updatedAt: Date;
}

const cartItemSchema = new Schema<ICartItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    size: { type: Number, required: true },
    color: { type: String, default: 'Core Black' },
    quantity: { type: Number, required: true, min: 1, max: 20 },
  },
  { _id: false }
);

const cartSchema = new Schema<ICart>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true }
);

export const CartModel = mongoose.models.Cart || mongoose.model<ICart>('Cart', cartSchema);
