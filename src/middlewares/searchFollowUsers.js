const { User } = require("../models");

const searchFollowUsers = async (req, res, next) => {
  try {
    const { id, targetId } = req.params;
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({message: "User not found.",});
    }

    const followingUser = await User.findById(targetId);
    if (!followingUser) {
      return res.status(404).json({message: "User to follow not found.",});
    }

    req.user = user;
    req.followingUser = followingUser;

    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Error searching users.",
    });
  }
};

module.exports = searchFollowUsers;
