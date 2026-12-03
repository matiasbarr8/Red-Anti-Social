
const validateFollowRelationship = (req, res, next) => {
  const user = req.user;
  const followingUser = req.followingUser;

  if (user._id.equals(followingUser._id)) {
    return res.status(400).json({message: "You cannot follow yourself.",});
  }

  const isFollowing = user.following.some((id) => id.equals(followingUser._id));

  if (req.method === "POST" && isFollowing) {
    return res.status(409).json({message: "You are already following this user.",});
  }

  if (req.method === "DELETE" && !isFollowing) {
    return res.status(404).json({message: "You are not following this user.",});
  }

  next();
};

module.exports = validateFollowRelationship;
