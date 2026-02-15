const fs = require("fs/promises");
const path = require("path");
const { generateFileName } = require("../helpers/helperFunction");
const { brotliCompress, brotliDecompress } = require("zlib");
const { encrypt, decrypt } = require("../utils/crypto");
const { promisify } = require("util")
const crypto = require("crypto");
const axios = require("axios");
const UserModel = require("../models/userSignupModel");
const uploadDocumentController = async (req, res) => {
  const fileName = generateFileName();
  try {
    const userId = req.user._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const documentTypeRaw = req.body.documentType;
    const frontFile = req.files?.frontPage?.[0];
    const backFile = req.files?.backPage?.[0];
    if (!frontFile || !backFile) {
      return res.status(400).json({
        message: "Frontpage and Backpage both are required *"
      });
    }
    if (!documentTypeRaw) {
      return res.status(400).send({
        success: false,
        message: "Document type is required *"
      })
    }
    const documentType = String(documentTypeRaw).toLowerCase().trim();
    const user = await UserModel.findOne({ _id: userId });
    if (!user) {
      return res.status(400).send({
        success: false,
        message: `Authentication failed!`
      })
    }
    // 2️⃣ Check if document already exists
    const alreadyExists = user.docs.some(
      doc => doc.documentType === documentType
    );

    if (alreadyExists) {
      return res.status(400).json({
        success: false,
        message: `${documentType} already exists`
      });
    }
    const privateKey = decrypt(user.privateKey);
    const pass = decrypt(user.passphrase);
    const folderPath = path.join(process.cwd(), "documents");
    const frontFileName = `${fileName}_front.enc`;
    const backFileName = `${fileName}_back.enc`;
    const frontPageFilePath = path.join(folderPath, frontFileName);
    const backPageFilePath = path.join(folderPath, backFileName);
    //=======================buffer
    const frontPageFileBuffer = frontFile.buffer;
    const backPageFileBuffer = backFile.buffer;
    //====================compress
    const brotliCompressAsync = promisify(brotliCompress);
    const compressedFrontPage = await brotliCompressAsync(frontPageFileBuffer);
    const compressedBackPage = await brotliCompressAsync(backPageFileBuffer);
    //==============================base64
    const compressedFrontPageBase64 = compressedFrontPage.toString("base64");
    const compressedBackPageBase64 = compressedBackPage.toString("base64");
    //=================================encrypt
    const encryptFrontPage = encrypt(compressedFrontPageBase64);
    const encryptBackPage = encrypt(compressedBackPageBase64);
    //============================== check folder exists 
    await fs.mkdir(folderPath, { recursive: true });
    //===================file creation
    await fs.writeFile(frontPageFilePath, encryptFrontPage);
    await fs.writeFile(backPageFilePath, encryptBackPage);
    //==========================checksum finger print
    const frontPageFileChecksum = crypto.createHash("sha256").update(frontFileName).update("|").update(encryptFrontPage).digest("hex")
    const backPageFileChecksum = crypto.createHash("sha256").update(backFileName).update("|").update(encryptBackPage).digest("hex");
    //===================================block chain call
    const { data } = await axios({
      method: "POST",
      url: "https://cmw.uax.network/create_new_txn",
      headers: {
        "Content-Type": "application/json"
      },
      data: {
        privatekey: privateKey,
        pass: pass,
        data: {
          frontPageFileId: frontPageFileChecksum,
          frontPageFileName: encrypt(frontFileName),
          backPageFileId: backPageFileChecksum,
          backPageFileName: encrypt(backFileName),
          documentType: documentType,
          userId: userId
        }

      }
    })
    if (data?.TxnData?.transactionId) {
      const { transactionId, timestamp, address } = data.TxnData;
      const userDoc = {
        transactionId,
        timestamp,
        address,
        frontPageFileId: frontPageFileChecksum,
        frontPageFileName: encrypt(frontFileName),
        backPageFileId: backPageFileChecksum,
        backPageFileName: encrypt(backFileName),
        documentType: documentType,
      }
      const documentTrn = await UserModel.findByIdAndUpdate({ _id: userId }, { $push: { docs: userDoc } }, { new: true });
      if (!documentTrn) {
        return res.status(404).send({
          success: false,
          message: "User not found"
        })
      }
      return res.status(200).send({
        success: true,
        message: "Document uploaded successfully.",
        data
      })

    }
    else {
      await fs.unlink(frontPageFilePath);
      await fs.unlink(backPageFilePath);
      return res.status(400).send({
        success: false,
        message: data
      })
    }
  } catch (error) {
    console.log("error", error)
    return res.status(500).send({
      success: false,
      message: "Server error!"
    })
  }
};
//============================
const readDocumentController = async (req, res) => {
  try {
    if (!req.body.documentType) {
      return res.status(400).send({
        success: false,
        message: "Document type is required *"
      })
    }
    const userId = req.user._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const documentType = String(req.body.documentType).trim();

    const user = await UserModel.findOne({ _id: userId },
      {
        privateKey: 1,
        passphrase: 1,
        docs: {
          $elemMatch: { documentType }
        }
      });
    if (!user || !user.docs.length) {
      return res.status(404).json({
        success: false,
        message: "Document not found"
      });
    } 
    //check file name exists
    const folderPath = path.join(process.cwd(), "documents");
    const frontFileName = user.docs[0].frontPageFileName;
    //=================================
    const backFileName = user.docs[0].backPageFileName;
    const filePath = path.join(folderPath, decrypt(frontFileName));
    //========================= Check if file exists
    try {
      await fs.access(filePath); // throws if file does not exist
    } catch {
      return res.status(404).send({
        success: false,
        message: "File not found"
      });
    }

    //========================= Read file
    const fileEncryptContent = await fs.readFile(filePath, "utf-8");

    //========================= Decrypt
    const decryptedCompressedBase64 = decrypt(fileEncryptContent);

    if (!decryptedCompressedBase64) {
      return res.status(400).send({
        success: false,
        message: "Failed to decrypt file"
      });
    }

    //========================= Convert base64 → Buffer
    const compressedBufFromDecrypt = Buffer.from(decryptedCompressedBase64, "base64");

    //========================= Async decompress
    const brotliDecompressAsync = promisify(brotliDecompress);
    const restoredOriginalBuffer = await brotliDecompressAsync(compressedBufFromDecrypt);

    //========================= Convert to base64 for response
    const base64StringConvert = restoredOriginalBuffer.toString("base64");

    //========================= Checksum
    const fileChecksum = crypto
      .createHash("sha256")
      .update(fileName)
      .update("|")
      .update(fileEncryptContent)
      .digest("hex");

    return res.status(200).send({
      success: true,
      data: base64StringConvert,
      checksum: fileChecksum
    });

  } catch (error) {
    return res.status(500).send({
      success: false,
      message: "Server Error!"
    });
  }
};

module.exports = { uploadDocumentController, readDocumentController }