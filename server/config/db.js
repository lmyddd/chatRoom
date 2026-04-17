const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/chatroom";

mongoose.set("strictQuery", true);

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log(`[mongo] connected: ${MONGO_URI}`);
  })
  .catch((err) => {
    console.error("[mongo] connect failed:", err.message);
  });

module.exports = mongoose;
