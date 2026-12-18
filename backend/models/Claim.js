
const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema({
  foundReportId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Report",
    required: true
  },

  requesterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  status: {
    type: String,
    enum: ["pending", "accepted", "rejected", "completed"],
    default: "pending"
  },

  verificationAnswer: {
    type: String,
    required: true,
    select: false
  },

  pickupDate: {
    type: Date,
    default: null
  },

  pickupLocation: {
    type: String,
    default: ""
  },

  decisionNote: {
    type: String,
    default: ""
  }
}, {
  timestamps: true
});

claimSchema.index(
  { foundReportId: 1, requesterId: 1 },
  { unique: true }
);

module.exports = mongoose.model("Claim", claimSchema);
