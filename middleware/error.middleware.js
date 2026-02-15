const express = require("express");
const router = express.Router();
const { uploadDocument } = require("../middleware/upload.middleware");
const { uploadDocumentController } = require("../controllers/upload.controller");

// wrapper function to catch Multer errors
const multerErrorHandler = (uploadMiddleware) => (req, res, next) => {
  uploadMiddleware(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      // Multer-specific errors
      return res.status(400).json({
        success: false,
        message: err.message // e.g., "Unexpected field"
      });
    } else if (err) {
      // Other errors
      return res.status(500).json({
        success: false,
        message: "Server error during file upload"
      });
    }
    next();
  });
};

// Route
router.post(
  "/upload-documents",
  multerErrorHandler(
    uploadDocument.fields([
      { name: "frontPage", maxCount: 1 },
      { name: "backPage", maxCount: 1 }
    ])
  ),
  uploadDocumentController
);
