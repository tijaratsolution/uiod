const mongoose = require("mongoose");
const UserSignupSchema = new mongoose.Schema({
    fullName: {
        type: String,
        trim: true,
        required: [true, "Full Name is required *"],
    },
    mobileNumber: {
        type: String,
        required: [true, "Mobile number is required *"],
    },
    email: {
       type: String,
       trim: true,
       required: [true, "Email is required *"] 
    },
    profile: {
        type: String,
        trim: true,
    },
    //====================md5 is used for data finger print
    md5: {  
        type: String,
        trim: true
    },
   password: {
    type: String,
    trim: true,
    required: [true, "Password is required *"]
    },
    publicKey: {
        type: String,
        trim: true
    },
    privateKey: {
        type: String,
        trim: true,
    },
    passphrase: {
        type: String,
        trim: true
    },
    docs: [
        {
            transactionId: {
                type: String,
                trim: true
            },
            address: {
                type: String,
                trim: true
            },
            timestamp: Number,
            frontPageFileId: { //=====================================finger print of file
                type: String,
                trim: true,
            },

            frontPageFileName: {
                type: String,
                trim: true
            },
            backPageFileId:{
                type: String,
                trim: true,
            },
             backPageFileName: {
                type: String,
                trim: true
            },
            documentType: {
                type: String,
                trim: true,
                lowercase: true
            },

        }
    ]
}, { timestamps: true });
module.exports = mongoose.model("UserSignup", UserSignupSchema);