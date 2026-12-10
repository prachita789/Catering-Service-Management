import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,

    },

    fullName: { type: String, required: true },


    eventType: {
      type: String,
      enum: ["Wedding", "Birthday", "Corporate", "Outdoor", "Other"],
      required: true,
    },
    // Event date stored in UTC
    eventDate: { type: Date, required: true },


    // Event calendar date in IST (YYYY-MM-DD)
    eventDay: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      immutable: true,
    },

    // Client's timezone
    timezone: { type: String, default: "UTC" },


    venue: { type: String, required: true },


    address: {
      fullAddress: { type: String },
      city: { type: String },
      state: { type: String },
      pincode: { type: String },
      country: { type: String, default: "India" },
    },


    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
    },

    guests: { type: Number, required: true },
    totalPrice: { type: Number, default: 0 },

    notes: { type: String },

    menuIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Menu",
      },
    ],

    menuSnapshot: {
      type: [
        {
          _id: false,
          menuId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Menu",
            required: true,
          },
          title: {
            type: String,
            required: true,
            trim: true,
          },
          price: {
            type: Number,
            required: true,
            min: 0,
          },
        },
      ],
      default: undefined,
    },

    // status used by admin dashboard
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true }
);


// Allow only one confirmed booking per event day
bookingSchema.index(
  { eventDay: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "confirmed",
    },
    name: "unique_confirmed_event_day",
  }
);


const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
