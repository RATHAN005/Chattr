const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
    {
        username: String,
        room: String,
        message: String,
        seen: {
            type: Boolean,
            default: false
        },
        reactions: {
            type: Map,
            of: [String],
            default: {}
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Message", messageSchema);