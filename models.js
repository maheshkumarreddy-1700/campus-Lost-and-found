
import mongoose from 'mongoose';

const { Schema, model } = mongoose;

// ============================================
// USER MODEL
// ============================================
const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student'
    }
  },
  {
    timestamps: true
  }
);

// ============================================
// ITEM MODEL (LOST & FOUND)
// ============================================
const itemSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      required: true
    },

    description: {
      type: String,
      required: true
    },

    location: {
      type: String,
      required: true
    },

    date: {
      type: Date,
      required: true
    },

    type: {
      type: String,
      enum: ['lost', 'found'],
      required: true
    },

    // Image URL stored after uploading the item photo
    imageUrl: {
      type: String,
      default: ''
    },

    // Item status
    status: {
      type: String,
      enum: ['open', 'claimed', 'returned', 'archived'],
      default: 'open'
    },

    // User who reported the item
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
);

// ============================================
// CLAIM MODEL
// ============================================
const claimSchema = new Schema(
  {
    item: {
      type: Schema.Types.ObjectId,
      ref: 'Item',
      required: true
    },

    claimant: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    message: {
      type: String,
      required: true,
      trim: true
    },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },

    reviewNote: {
      type: String,
      default: ''
    },

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

// ============================================
// INDEXES
// ============================================

// Item search
itemSchema.index({ name: 'text', description: 'text' });
itemSchema.index({ category: 1, type: 1, status: 1 });
itemSchema.index({ location: 1 });
itemSchema.index({ createdAt: -1 });

// Claims
claimSchema.index({ item: 1, claimant: 1 });
claimSchema.index({ status: 1, createdAt: -1 });

// ============================================
// EXPORT MODELS
// ============================================

export const User =
  mongoose.models.User || model('User', userSchema);

export const Item =
  mongoose.models.Item || model('Item', itemSchema);

export const Claim =
  mongoose.models.Claim || model('Claim', claimSchema);
