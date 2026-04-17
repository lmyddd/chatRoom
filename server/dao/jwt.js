const jwt = require("jsonwebtoken");
const secret = process.env.JWT_SECRET;

function getSecret() {
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
}

exports.generateToken = function (id, res) {
  let payload = { id: id, time: new Date() };
  let token = jwt.sign(payload, getSecret(), {
    expiresIn: 60 * 60 * 24 * 120,
  });
  return token;
};

exports.verifyToken = function (e) {
  let payload = jwt.verify(e, getSecret());
  return payload;
};
