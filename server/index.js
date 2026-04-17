require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();
const HTTP_PORT = Number(process.env.HTTP_PORT || 3000);
const SOCKET_PORT = Number(process.env.SOCKET_PORT || 8082);
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";

// socket.io
const socketServer = app.listen(SOCKET_PORT);
const io = require("socket.io").listen(socketServer);
require("./dao/socket")(io);

app.use(cors({ origin: CORS_ORIGIN }));

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello World!");
});

require("./router/index")(app);
require("./router/files")(app);

app.use(express.static(__dirname + "/data"));

//404页面
app.use(function (req, res, _next) {
  let err = new Error("Not Found");
  err.status = 404;
  _next(err);
});

// 出现错误处理
app.use(function (err, req, res, _next) {
  res.status(err.status || 500);
  res.send(err.message);
});

app.listen(HTTP_PORT, () => {
  console.log(`[http] started on: ${HTTP_PORT}`);
});

console.log(`[socket] started on: ${SOCKET_PORT}`);
