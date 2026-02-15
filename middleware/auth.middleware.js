const UserModel = require("../models/userSignupModel");
const jwt = require("jsonwebtoken");
const userAuthentication = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
            
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).send({
                success: false,
                message: "Authorization token required"
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.SECRET_KEY);

        const user = await UserModel.findById(decoded._id);
        // .select("_id role isActive");

        if (!user) {
            return res.status(401).send({
                success: false,
                message: "Invalid token"
            });
        }

        // if (!user.isActive) {
        //     return res.status(403).send({
        //         success: false,
        //         message: "User account is blocked"
        //     });
        // }

        req.user = user;
        next();
    } catch (err) {
        if (err.name === "TokenExpiredError") {
            return res.status(401).send({
                success: false,
                message: "Session expired. Please login again."
            });
        }

        if (err.name === "JsonWebTokenError") {
            return res.status(401).send({
                success: false,
                message: "Invalid token"
            });
        }
        return res.status(500).send({
            success: false,
            message: "Authentication failed"
        });
    }
};

module.exports = { userAuthentication }