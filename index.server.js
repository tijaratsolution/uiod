const express = require("express");
const axios = require("axios");
const cors = require("cors");
const createConnection = require("./config/connection");
//==============to connect env file
require("dotenv").config();
const app = express();
createConnection();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
//==========================api
const userApi = require("./routes/routes");
app.use("/api", userApi);
app.listen(process.env.PORT_NUMBER, ()=> [
    console.log(`Server is running on port ${process.env.PORT_NUMBER}`)
])