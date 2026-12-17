const express = require("express");
const path = require("node:path");

const app = express();
app.use(express.static(path.join(__dirname, "public")));
app.listen(3003, () => console.log("Running at http://localhost:3003"));
