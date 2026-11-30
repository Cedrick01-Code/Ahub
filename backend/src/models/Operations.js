import mongoose from 'mongoose';

const options = { timestamps: true };
const schema = (fields, indexes = []) => { const value = new mongoose.Schema(fields, options); const idxArray = Array.isArray(indexes) ? indexes : [indexes]; idxArray.forEach(index => { if (Array.isArray(index)) { value.index(...index); } else { value.index(index); } }); return value; };

// Product - Enhanced for Market
export const Product = mongoose.models.Product || mongoose.model('Product', schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  description: String,
  enterprise: String,
  category: { type: String, enum: ['crops', 'vegetables', 'fruits', 'eggs', 'milk', 'poultry', 'livestock', 'other'], required: true, index: true },
  subcategory: String,
  quantity: { type: Number, required: true },
  unit: { type: String, enum: ['kg', 'piece', 'crate', 'litre', 'dozen', 'bag', 'tonne', 'head'], required: true },
  price: { type: Number, required: true },
  priceUnit: { type: String, enum: ['kg', 'piece', 'crate', 'litre', 'dozen', 'bag', 'tonne', 'head'], required: true },
  availableAt: Date,
  status: { type: String, enum: ['available', 'paused', 'sold', 'soldout', 'draft'], default: 'available', index: true },
  regionPath: [String],
  latitude: Number,
  longitude: Number,
  governmentPrice: Number,
  images: [{ url: String, publicId: String, caption: String }],
  primaryImage: { url: String, publicId: String },
  attributes: { organic: Boolean, certified: Boolean, harvestDate: Date, expiryDate: Date, breed: String, age: String, weight: Number },
  views: { type: Number, default: 0 },
  soldoutAt: Date,
  deletedAt: Date,
  featured: { type: Boolean, default: false }
}, [{ farmerId: 1, status: 1, createdAt: -1 }, { category: 1, status: 1 }, { enterprise: 1 }]));

// Favorite/Wishlist
export const Favorite = mongoose.models.Favorite || mongoose.model('Favorite', schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true }
}, [{ customerId: 1, productId: 1 }]));

// Cart
export const Cart = mongoose.models.Cart || mongoose.model('Cart', schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    addedAt: { type: Date, default: Date.now }
  }]
}));

// Review/Rating
export const Review = mongoose.models.Review || mongoose.model('Review', schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: String,
  images: [String],
  farmerResponse: { text: String, respondedAt: Date },
  helpful: { type: Number, default: 0 }
}, [{ productId: 1, createdAt: -1 }, { customerId: 1 }]));

// Order - Enhanced with full lifecycle
export const Order = mongoose.models.Order || mongoose.model('Order', schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true },
  unit: String,
  unitPrice: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  currency: { type: String, default: 'RWF' },
  deliveryAddress: { sector: String, cell: String, village: String, coordinates: { lat: Number, lng: Number }, instructions: String },
  deliveryMethod: { type: String, enum: ['pickup', 'delivery', 'meetup'], default: 'pickup' },
  deliveryFee: { type: Number, default: 0 },
  paymentMethod: { type: String, enum: ['cash_on_delivery', 'mobile_money', 'bank_transfer', 'card'], default: 'cash_on_delivery' },
  paymentStatus: { type: String, enum: ['pending', 'partial', 'paid', 'refunded', 'failed'], default: 'pending', index: true },
  paymentReference: String,
  status: { type: String, enum: ['requested', 'confirmed', 'processing', 'ready', 'out_for_delivery', 'completed', 'cancelled', 'rejected'], default: 'requested' },
  rejectionReason: String,
  cancellationReason: String,
  agreedAt: Date,
  collectionAt: Date,
  deliveredAt: Date,
  completedAt: Date,
  messages: [{ senderId: mongoose.Schema.Types.ObjectId, text: String, image: String, createdAt: { type: Date, default: Date.now } }],
  events: [{ status: String, note: String, actorId: mongoose.Schema.Types.ObjectId, createdAt: { type: Date, default: Date.now } }],
  reviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Review' }
}, [[{ customerId: 1, createdAt: -1 }], [{ farmerId: 1, createdAt: -1 }], { status: 1 }]));

// Conversation/Message
export const Conversation = mongoose.models.Conversation || mongoose.model('Conversation', schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  participantRoles: { type: Map, of: String },
  relatedProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  relatedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  subject: String,
  lastMessage: { text: String, senderId: mongoose.Schema.Types.ObjectId, createdAt: Date },
  lastReadBy: { type: Map, of: Date },
  unreadCount: { type: Map, of: Number, default: {} },
  isActive: { type: Boolean, default: true },
  blockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  blockedAt: Date
}, [{ 'participants': 1 }, { 'participants': 1, 'updatedAt': -1 }]));

export const Message = mongoose.models.Message || mongoose.model('Message', schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  text: String,
  image: String,
  productShare: { productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' }, title: String, price: Number, image: String },
  orderShare: { orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' }, status: String },
  readAt: Date,
  reported: { type: Boolean, default: false },
  reportReason: String
}, [{ conversationId: 1, createdAt: -1 }, { senderId: 1, createdAt: -1 }]));

// Report Issues
export const Issue = mongoose.models.Issue || mongoose.model('Issue', schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sectorId: { type: String, index: true },
  title: { type: String, required: true },
  category: { type: String, enum: ['crop', 'livestock', 'disease', 'pests', 'weather', 'equipment', 'irrigation', 'soil', 'other'], required: true, index: true },
  subcategory: String,
  affectedPlotId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plot' },
  cropAnimal: String,
  description: { type: String, required: true },
  media: [{ url: String, type: { type: String, enum: ['image', 'video'] }, caption: String }],
  location: { sector: String, cell: String, village: String, coordinates: { lat: Number, lng: Number } },
  dateObserved: { type: Date, required: true },
  urgency: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
  contactPreference: { type: String, enum: ['phone', 'message', 'visit', 'any'], default: 'any' },
  status: { type: String, enum: ['submitted', 'under_review', 'assigned', 'investigation', 'assistance_provided', 'resolved', 'closed'], default: 'submitted', index: true },
  assignedOfficerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedAt: Date,
  responses: [{
    officerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: String,
    action: { type: String, enum: ['recommendation', 'info_request', 'status_update', 'referral'] },
    media: [String],
    createdAt: { type: Date, default: Date.now }
  }],
  resolution: String,
  resolvedAt: Date,
  closedAt: Date,
  satisfactionRating: { type: Number, min: 1, max: 5 },
  feedback: String
}, [{ farmerId: 1, createdAt: -1 }, { sectorId: 1, status: 1 }, { urgency: 1 }, { assignedOfficerId: 1 }]));

// Vet Visit Request
export const VetVisit = mongoose.models.VetVisit || mongoose.model('VetVisit', schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sectorId: { type: String, index: true },
  title: { type: String, required: true },
  animalType: { type: String, enum: ['cattle', 'goats', 'pigs', 'poultry', 'sheep', 'rabbits', 'other'], required: true },
  breed: String,
  numberOfAnimals: { type: Number, required: true, min: 1 },
  animalIdentification: String,
  healthProblem: String,
  symptomsDescription: String,
  symptomsStartedAt: Date,
  urgency: { type: String, enum: ['routine', 'urgent', 'emergency'], required: true },
  plotId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plot' },
  preferredDate: Date,
  preferredTime: { type: String, enum: ['morning', 'afternoon', 'evening', 'any'], default: 'any' },
  location: { sector: String, cell: String, village: String, coordinates: { lat: Number, lng: Number } },
  attachments: [{ url: String, type: { type: String, enum: ['image', 'video'] }, caption: String }],
  additionalNotes: String,
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'scheduled', 'on_the_way', 'in_progress', 'completed', 'cancelled'], default: 'pending', index: true },
  rejectionReason: String,
  assignedVetId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  scheduledAt: Date,
  startedAt: Date,
  completedAt: Date,
  diagnosis: String,
  treatment: String,
  medication: String,
  followUpRecommendations: String,
  followUpDate: Date,
  reportGenerated: { type: Boolean, default: false },
  reportUrl: String
}, [{ farmerId: 1, createdAt: -1 }, { sectorId: 1, status: 1 }, { urgency: 1 }, { assignedVetId: 1 }]));

// Plot
export const Plot = mongoose.models.Plot || mongoose.model('Plot', schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true },
  enterprise: { type: String, required: true },
  category: { type: String, enum: ['plants', 'animals'], default: 'plants' },
  ownership: { type: String, enum: ['owned', 'leased', 'communal'], default: 'owned' },
  area: Number,
  unit: String,
  gpsLatitude: Number,
  gpsLongitude: Number,
  soilType: { type: String, enum: ['clay', 'sandy', 'loamy', 'silty', 'peaty', 'chalky', 'other'], default: 'loamy' },
  irrigation: { type: String, enum: ['rainfed', 'drip', 'sprinkler', 'manual', 'flood', 'other'], default: 'rainfed' },
  cropName: String,
  cropVariety: String,
  expectedYield: Number,
  yieldUnit: String,
  animalType: String,
  breed: String,
  population: Number,
  plantedAt: Date,
  expectedHarvest: Date,
  stage: { type: String, default: 'planning' },
  nextAction: String,
  lastActivityAt: Date,
  regionPath: [String],
  description: String
}));

export const PlotActivity = mongoose.models.PlotActivity || mongoose.model('PlotActivity', schema({
  plotId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plot', required: true, index: true },
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['planting', 'watering', 'fertilizing', 'inspection', 'harvest', 'other'], default: 'other' },
  note: { type: String, required: true },
  occurredAt: { type: Date, default: Date.now }
}));

export const FieldTask = mongoose.models.FieldTask || mongoose.model('FieldTask', schema({
  sectorId: { type: String, required: true, index: true },
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  instructions: String,
  enterprise: String,
  dueAt: Date,
  snoozedUntil: Date,
  status: { type: String, enum: ['assigned', 'submitted', 'approved', 'returned'], default: 'assigned', index: true },
  completionNote: String,
  completedAt: Date,
  reviewedBy: mongoose.Schema.Types.ObjectId,
  reviewedAt: Date,
  reviewNote: String
}));

export const Announcement = mongoose.models.Announcement || mongoose.model('Announcement', schema({
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  body: { type: String, required: true },
  level: { type: String, enum: ['local', 'district', 'province', 'national'], required: true, index: true },
  province: String,
  district: String,
  sector: String,
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
  priority: { type: String, enum: ['normal', 'high', 'urgent'], default: 'normal' },
  publishedAt: Date,
  archivedAt: Date,
  publishAt: Date,
  expiresAt: Date,
  sourceUrl: String,
  sourceLabel: String
}, { title: 'text', body: 'text' }));

export const AnnouncementAck = mongoose.models.AnnouncementAck || mongoose.model('AnnouncementAck', schema({
  announcementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Announcement', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  seenAt: Date,
  acknowledgedAt: Date
}, { announcementId: 1, userId: 1 }));

export const Notification = mongoose.models.Notification || mongoose.model('Notification', schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: String,
  body: String,
  entityType: String,
  entityId: mongoose.Schema.Types.ObjectId,
  // Stable per-recipient key makes announcement fan-out safe to retry.
  dedupeKey: { type: String, unique: true, sparse: true },
  readAt: Date
}));

export const AssistantTurn = mongoose.models.AssistantTurn || mongoose.model('AssistantTurn', schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  question: String,
  answer: String,
  topic: String
}));

// Problem - Simple farm issue reporting
export const Problem = mongoose.models.Problem || mongoose.model('Problem', schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sectorId: { type: String, index: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  enterprise: String,
  status: { type: String, enum: ['pending', 'in_progress', 'solved'], default: 'pending', index: true },
  resolution: String,
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolvedAt: Date,
  escalatedAt: Date
}, [{ farmerId: 1, createdAt: -1 }, { sectorId: 1, status: 1 }]));

// Visit - Veterinary visit requests (simple version)
export const Visit = mongoose.models.Visit || mongoose.model('Visit', schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sectorId: { type: String, index: true },
  enterprise: String,
  concern: { type: String, required: true },
  preferredAt: Date,
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'rescheduled'], default: 'pending', index: true },
  decisionReason: String,
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  scheduledAt: Date
}, [{ farmerId: 1, createdAt: -1 }, { sectorId: 1, status: 1 }]));