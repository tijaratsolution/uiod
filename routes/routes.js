const express = require("express");
const { userSignup, userSigninController, createPublicKey } = require("../controllers/userSignupController");
const { uploadDocumentController, readDocumentController } = require("../controllers/documentController");
const { uploadDocument } = require("../middleware/upload.middleware");
const { userAuthentication } = require("../middleware/auth.middleware");
const routes = express.Router();
//===================multer configuration
routes.post("/create-user", uploadDocument.single("profile"), userSignup);
routes.post("/user-signin", userSigninController);
//=======================create public key
routes.post("/create-public-key", createPublicKey);
//==============================upload document
routes.post("/upload-passport",userAuthentication, uploadDocument.fields([{ name: "frontPage", maxCount: 1 },{ name: "backPage", maxCount: 1 }]), uploadDocumentController);
routes.post("/upload-pan-card");
routes.post("/upload-aadhar-card");
routes.post("/upload-marriage-certificate");
routes.post("/upload-halal-certificate");
routes.post("/read-documents",userAuthentication, readDocumentController);

module.exports = routes;