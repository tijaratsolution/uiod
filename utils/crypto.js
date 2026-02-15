const crypto = require("crypto");
const SECRET_KEY = crypto
  .createHash("sha256")
  .update(String(process.env.CRYPTO_SECRET_KEY))
  .digest() // default = Buffer (32 bytes)
//===================randon encrypt
const encrypt = (text) => {
  try {
    if (!text) return null;

    const iv = crypto.randomBytes(16); // random IV
    const cipher = crypto.createCipheriv(
      "aes-256-cbc",
      Buffer.from(SECRET_KEY),
      iv
    );

    let encrypted = cipher.update(text, "utf8", "base64");
    encrypted += cipher.final("base64");

    // iv + encrypted text
    return iv.toString("base64") + ":" + encrypted;
  } catch (error) {
    console.error("Encryption Error:", error);
    return null;
  }
};

// ===================== decrypt
const decrypt = (encryptedText) => {
  try {
    if (!encryptedText) return null;

    const parts = encryptedText.split(":");
    const iv = Buffer.from(parts[0], "base64");
    const encryptedData = parts[1];

    const decipher = crypto.createDecipheriv(
      "aes-256-cbc",
      Buffer.from(SECRET_KEY),
      iv
    );

    let decrypted = decipher.update(encryptedData, "base64", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  } catch (error) {
    console.error("Decryption Error:", error);
    return null;
  }
};

module.exports = { encrypt, decrypt};
