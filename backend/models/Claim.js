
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

  messages: {
    type: [{
      senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      text: { type: String, required: true, maxlength: 1000 },
      sentAt: { type: Date, default: Date.now }
    }],
    default: [],
    select: false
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

claimSchema.index({ foundReportId: 1 }, {
  unique: true,
  partialFilterExpression: { status: { $in: ["accepted", "completed"] } },
  name: "one_accepted_claim_per_report"
});

module.exports = mongoose.model("Claim", claimSchema);
