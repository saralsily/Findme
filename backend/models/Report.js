const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    reportId: {
      type: String,
      unique: true,
      sparse: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    type: {
      type: String,
      enum: ["lost", "found"],
      required: true
    },
    category: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    image: {
      type: String,
      default: ""
    },
    location: {
      type: String,
      required: true,
      trim: true
    },
    eventTime: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      default: "open",
      trim: true
    },
    custody: {
      type: String,
      enum: ["", "held", "security", "left"],
      default: ""
    },
    currentLocation: {
      type: String,
      default: "",
      trim: true
    },
    custodyUpdatedAt: { type: Date, default: null },
    verificationQuestion: {
      type: String,
      default: "",
      trim: true
    }
  },
  { timestamps: true }
);

reportSchema.pre("save", function () {
  if (!this.reportId) {
    this.reportId = this._id.toString();
  }
});

reportSchema.set("toJSON", {
  virtuals: true,
  transform: function (_doc, ret) {
    ret.id = ret._id.toString();
    ret.reportId = ret.reportId || ret._id.toString();
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model("Report", reportSchema);