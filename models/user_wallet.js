const mongoose = require("mongoose");
const userAddressSchema = new mongoose.Schema({
            Address: {
                type: String,
                trim: true,
                required: [true, "Address is required"],
            },
            PrivateKey: {
                 type: String,
                trim: true,
                required: [true, "Private key is required"],
            },
            passphrase: {
                type: String,
                trim: true
            },
            isUsed: {
                type: String,
                trim: true,
                default: "no"
            }
}, {timestamps: true});
module.exports = mongoose.model("UserWalletAddress", userAddressSchema);