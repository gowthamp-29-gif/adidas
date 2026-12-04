import mongoose, { Schema, type Document } from 'mongoose';

export interface IProductSpec {
  upper: string;
  midsole: string;
  outsole: string;
  weight: string;
  drop: string;
  fit: string;
  origin: string;
}

export interface IProduct extends Document {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  gender: 'men' | 'women' | 'unisex';
  collectionTag: string;
  description: string;
  price: number;
  discountPrice: number | null;
  images: string[];
  sizes: number[];
  colors: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  specifications: IProductSpec;
  modelUrl: string | null;
  featured: boolean;
  bestseller: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    productId: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: 'text' },
    brand: { type: String, default: 'STRIDE', trim: true },
    category: {
      type: String,
      required: true,
      enum: [
        'Running shoes',
        'Lifestyle sneakers',
        'Originals',
        'Basketball shoes',
        'Training shoes',
        'Casual sneakers',
        'Performance shoes',
        'Premium collections',
      ],
      index: true,
    },
    gender: { type: String, enum: ['men', 'women', 'unisex'], default: 'unisex', index: true },
    collectionTag: { type: String, default: 'Monochrome Studio', trim: true, index: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 1 },
    discountPrice: { type: Number, default: null },
    images: { type: [String], required: true, validate: [(v: string[]) => v.length > 0, 'At least one image is required'] },
    sizes: { type: [Number], required: true },
    colors: { type: [String], required: true },
    stock: { type: Number, required: true, min: 0, default: 25 },
    rating: { type: Number, default: 4.8, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    specifications: {
      upper: { type: String, default: 'Engineered Primeknit Monochrome Mesh' },
      midsole: { type: String, default: 'Dual-Density Energy Return Foam' },
      outsole: { type: String, default: 'High-Abrasion Continental Carbon Rubber' },
      weight: { type: String, default: '295 g (UK 8.5)' },
      drop: { type: String, default: '8 mm' },
      fit: { type: String, default: 'True to size' },
      origin: { type: String, default: 'Germany Design Lab' },
    },
    modelUrl: { type: String, default: null },
    featured: { type: Boolean, default: false, index: true },
    bestseller: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

productSchema.index({ price: 1, category: 1 });
productSchema.index({ createdAt: -1 });

export const ProductModel = mongoose.models.Product || mongoose.model<IProduct>('Product', productSchema);
