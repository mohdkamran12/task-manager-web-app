const jwt = require("jsonwebtoken");

const signToken = (userId, role) => {
  const secret = process.env.JWT_SECRET || "dev_secret";
  return jwt.sign({ userId, role }, secret, { expiresIn: "7d" });
};

module.exports = { signToken };
