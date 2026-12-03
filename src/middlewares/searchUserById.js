const { User } = require("../models");

const searchUserById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select("nickName email");
    if (!user) {
      return res.status(404).json({ message: "User not found.",});
    }
    req.user = user;
    next();
  } catch (error) {
    res.status(500).json({ message: "Error getting user.",});
  }
};

module.exports = searchUserById;