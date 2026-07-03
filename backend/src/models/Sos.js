const mongoose = require('mongoose');

const sosSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    phone: { type: String, default: '' },
    disasterType: {
      type: String,
      enum: ['Flood', 'Earthquake', 'Accident', 'Fire', 'Medical', 'Other'],
      default: 'Other'
    },
    message: { type: String, default: '' },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    },
    status: { type: String, enum: ['active', 'assigned', 'resolved'], default: 'active' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sos', sosSchema);
