import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IWishlist extends Document {
  userId: Types.ObjectId | string;
  products: (Types.ObjectId | string)[];
  updatedAt: Date;
}

const wishlistSchema = new Schema<IWishlist>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  },
  { timestamps: true }
);

export const WishlistModel = mongoose.models.Wishlist || mongoose.model<IWishlist>('Wishlist', wishlistSchema);
