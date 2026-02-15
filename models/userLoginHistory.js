const mongoose = require("mongoose");
const userLoginHistorySchema = new mongoose.Schema({
    loginHistory: [
        {
            ipAddress: String,
            device: String,
            browser: String,
            os: String,
            time: Date,

        }
    ]
})
module.exports = mongoose.model("LoginHistory", userLoginHistorySchema);