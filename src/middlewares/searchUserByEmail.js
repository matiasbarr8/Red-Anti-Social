const { User } = require("../models");

const searchUserByEmail = async (req, res, next) => {
  try {
    const { email, nickName } = req.body;
    const { id } = req.params;
    if (email) {
      const user = await User.findOne({ email });
      if (user && user._id.toString() !== id) {
        return res.status(409).json({message: "The email is already registered.",});
      }
    }
    if (nickName) {
      const user = await User.findOne({ nickName });
      if (user && user._id.toString() !== id) {
        return res.status(409).json({message: "The nickname is already registered.",});
      }
    }
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error checking user email or nickname.",});
  }
};
module.exports = searchUserByEmail;