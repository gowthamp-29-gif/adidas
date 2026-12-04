import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IOrderItem {
  productId: string;
  productCode: string;
  name: string;
  image: string;
  size: number;
  color: string;
  quantity: number;
  unitPrice: number;
}

export interface IOrderAddress {
  fullName: string;
  phone: string;
  email: string;
  houseNumber: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface IOrder extends Document {
  orderNumber: string;
  userId: Types.ObjectId | string;
  customerName: string;
  customerEmail: string;
  items: IOrderItem[];
  shippingAddress: IOrderAddress;
  subtotal: number;
  discount: number;
  shippingCost: number;
  totalAmount: number;
  paymentMethod: 'stripe' | 'cod';
  paymentStatus: 'pending' | 'paid' | 'demo_paid' | 'failed';
  stripeSessionId?: string;
  orderStatus: 'placed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    items: [
      {
        productId: { type: String, required: true },
        productCode: { type: String, required: true },
        name: { type: String, required: true },
        image: { type: String, required: true },
        size: { type: Number, required: true },
        color: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true, min: 0 },
      },
    ],
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, required: true },
      houseNumber: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, required: true },
    },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    shippingCost: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ['stripe', 'cod'], required: true },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'demo_paid', 'failed'], default: 'pending' },
    stripeSessionId: { type: String, default: undefined },
    orderStatus: {
      type: String,
      enum: ['placed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'placed',
      index: true,
    },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });

export const OrderModel = mongoose.models.Order || mongoose.model<IOrder>('Order', orderSchema);
