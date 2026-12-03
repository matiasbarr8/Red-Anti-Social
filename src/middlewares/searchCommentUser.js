const { User } = require("../models");

const searchCommentUser = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({message: "User not found.",});
    }
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error getting user.",});
  }
};

module.exports = searchCommentUser;