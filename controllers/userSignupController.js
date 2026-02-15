
const UserModel = require("../models/userSignupModel");
const jsonWebToken = require("jsonwebtoken");
const { decrypt, encrypt } = require("../utils/crypto");
const UAParser = require("ua-parser-js");
const LoginHistoryModel = require("../models/userLoginHistory");
const axios = require("axios");
const { generateRandom16CharString } = require("../helpers/helperFunction");
const UserWalletModel = require("../models/user_wallet");
const crypto = require("crypto");
const { brotliCompressSync, brotliDecompressSync } = require("zlib");
const userAddressModel = require("../models/user_wallet")
//=============================================
const userSignup = async (req, res) => {
    try {
        const { fullName, mobileNumber, email, password } = req.body;
        //========================= validation
        const validations = [
            {
                key: "fullName",
                validate: val => !!val,
                message: "Full name is required *"
            },
            {
                key: "email",
                validate: val => !!val,
                message: "Email is required *"
            },
            {
                key: "password",
                validate: val => !!val,
                message: "Password is required *"
            },
            {
                key: "mobileNumber",
                validate: val => !!val,
                message: "Mobile number is required *"
            },
            {
                key: "mobileNumber",
                validate: val => /^[6-9]\d{9}$/.test(val),
                message: "Invalid mobile number!"
            }
        ];
        for (const rule of validations) {
            const value = req.body[rule.key];

            if (!rule.validate(value)) {
                return res.status(400).send({
                    success: false,
                    message: rule.message
                });
            }
        }

        //===================== checking for user existence by mobile number
        const isUserExists = await UserModel.findOne({ mobileNumber: mobileNumber, email: email });
        if (isUserExists === null) {
          //  const doc = await userAddressModel.findOneAndUpdate({ isUsed: "no" }, { $set: { isUsed: "yes" } }, { sort: { createdAt: -1 }, new: true });
            const address = "maxRc3EQUCMX.uaxn";
            const privatekey = "553246736447566b583139774f433170584a64726c7a66684759777571783663726676655a396b302b7561326d6970684d6d69532f4575465256685177622b35";
            //=============to call block chain api
            const randomPassword = generateRandom16CharString();
            const userCreateObject = {
                fullName: fullName,
                mobileNumber: mobileNumber,
                publicKey: address,
                privateKey: encrypt(privatekey),
                passphrase: encrypt("354bc2b0-b091-45e1-84da-e1c7653a154d"),
                password: encrypt(password),
                email: email
            };
            if (req.file) {
                const rawBuffer = req.file.buffer;
                const compressedBuffer = brotliCompressSync(rawBuffer);
                const compressedBase64 = compressedBuffer.toString("base64");
                userCreateObject.md5 = crypto.createHash("md5").update(compressedBase64).digest("hex");
                // 4️⃣ encrypt compressedBase64
                userCreateObject.profile = encrypt(compressedBase64);
            }
            const createUser = new UserModel(userCreateObject);
            await createUser.save();
            if (createUser) {
                //===========================login history
                const loginHistory = new LoginHistoryModel({ _id: createUser._id });
                await loginHistory.save();
                return res.status(200).send({
                    success: true,
                    message: "User successfully created!"
                })
            }
            else {
                return res.status(400).send({
                    success: false,
                    message: "Could not create"
                })
            }

        }
        else {
            return res.status(400).send({
                success: false,
                message: "User already exists!"
            })
        }
    } catch (error) {
        return res.status(500).send({
            success: false,
            message: "Server Error"
        })
    }
};
//============================user signin
const userSigninController = async (req, res) => {
    try {
        if (!req.body.mobileNumber) {
            return res.status(400).send({
                success: false,
                message: "Mobile number is required *"
            })
        }
        //====================checking user device 


        const mobileNumber = String(req.body.mobileNumber).trim();
        const verifyMobileNumber = await UserModel.findOne({ mobileNumber });
        if (verifyMobileNumber === null) {
            return res.status(400).send({
                success: false,
                message: "Invalid mobile number"
            })
        }
        else {
            const { fullName, mobileNumber, profile } = verifyMobileNumber;
            // DECRYPT
            const decryptedCompressedBase64 = decrypt(profile);
            // convert base64 → compressed buffer
            const compressedBufFromDecrypt = Buffer.from(
                decryptedCompressedBase64,
                "base64"
            );
            // now decompress
            const restoredOriginalBuffer = brotliDecompressSync(
                compressedBufFromDecrypt
            );
            // now restoredOriginalBuffer is the *original raw image buffer*
            const base64StringConvert =
                restoredOriginalBuffer.toString("base64");

            // final base64 for preview
            // const finalBase64 = `data:${req.file.mimetype};base64,${base64StringConvert}`;
            const userObject = {
                fullName: fullName,
                mobileNumber: mobileNumber,
                profile: base64StringConvert
            };
            //=========================device information and location tracker
            const ipAddress = req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress;
            const userAgent = req.headers["user-agent"];
            const parser = new UAParser(userAgent);
            const deviceInfo = parser.getResult();
            //========================================token expiration for mobile and browser
            let token;
            const isApp = req.headers["x-client-type"] === "mobile";
            if (isApp) {
                token = jsonWebToken.sign({ _id: verifyMobileNumber._id }, process.env.SECRET_KEY)
            }
            else {
                token = jsonWebToken.sign({ _id: verifyMobileNumber._id }, process.env.SECRET_KEY, { expiresIn: "24h" })
            }
            //=========================== success login history
            const loginHistoryObject = {
                ipAddress,
                device: deviceInfo.ua || "unknown",
                browser: deviceInfo.browser || "unknown",
                os: deviceInfo.os || "unknown",
                time: new Date()
            };
            await LoginHistoryModel.findOneAndUpdate(
                { _id: verifyMobileNumber._id },
                {
                    $push: {
                        loginHistory: {
                            $each: [loginHistoryObject],
                            $position: 0
                        }
                    }
                }
            );

            return res.status(200).send({
                success: true,
                message: "Login Successfull",
                // user: userObject,
                token,
                deviceInfo: {
                    ua: deviceInfo.ua,
                    browser: deviceInfo.browser,
                    os: deviceInfo.os
                },
                ipAddress,
            })
        }
    } catch (error) {
        console.log("error", error);
        return res.status(500).send({
            success: false,
            message: "Server error!"
        })
    }
}
const createPublicKey = async (req, res) => {
    try {
        for (let i = 0; i < 100; i++) {
            const randomPassword = generateRandom16CharString();
            const { data } = await axios({
                url: "https://cmw.uax.network/generate_new_wallet_address",
                method: "POST",
                data: {
                    passphrase: randomPassword
                }
            });

            const walletObject = {
                Address: data.Address,
                PrivateKey: encrypt(data.PrivateKey),
                passphrase: encrypt(randomPassword)
            };

            const wallet = new UserWalletModel(walletObject);
            await wallet.save();

            console.log(`Wallet ${i + 1} created`);
        }


    } catch (error) {

    }
}

module.exports = { userSignup, userSigninController, createPublicKey };