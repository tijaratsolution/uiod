const multer = require("multer");
const storage = multer.memoryStorage();
const uploadDocument = multer({
    storage,
    limits: {fileSize: 2 * 1024 * 1024}
});
module.exports = {uploadDocument}