const { User, Post, Comment, PostImages } = require("../models");
const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { invalidatePostsCache } = require("../config/redis");

const createUser = async (req, res) => {
  try {
    const { nickName, email, password } = req.body;
    const user = await User.create({
      nickName,
      email,
      password: await bcrypt.hash(password, 10),
    });
    res.status(201).json({message: "Successfully created user!! ",user: {_id: user._id,nickName: user.nickName,email: user.email,},});
  } catch (error) {
    console.error(error);
    if (error.code === 11000) {
      if (error.keyPattern?.nickName) {
        return res.status(409).json({message: "The nickname is already registered.",});
      }
      if (error.keyPattern?.email) {
        return res.status(409).json({message: "The email is already registered.",});
      }
    }
    res.status(500).json({ message: "Error creating the user.",});
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("nickName email");
    res.status(200).json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting users.",});
  }
};

const getUser = async (req, res) => {
  res.status(200).json(req.user);
};

const updateUser = async (req, res) => {
  try {
    const user = req.user;
    const changes = { ...req.body };
    if (changes.password) {
      changes.password = await bcrypt.hash(changes.password, 10);
    }
    user.set(changes);
    await user.save();
    res.status(200).json({ message: "Successfully updated!!",});
  } catch (error) {
    console.error(error);
     if (error.code === 11000) {
      if (error.keyPattern?.nickName) {
        return res.status(409).json({message: "The nickname is already registered.",});
      }

      if (error.keyPattern?.email) {
        return res.status(409).json({message: "The email is already registered.",});
      }
    }
    res.status(500).json({ message: "Error updating user.",});
  }
};

const deleteUser = async (req, res) => {
  let session;
  try {
    session = await mongoose.startSession();
    const userId = req.user._id;

    const posts = await Post.find({ userId }).select("_id");
    const postIds = posts.map((post) => post._id);

    const images = await PostImages.find({postId: { $in: postIds },}).select("url");

    await session.withTransaction(async () => {
      await Comment.deleteMany({
        $or: [{ userId }, { postId: { $in: postIds } }],
      }).session(session);
      await PostImages.deleteMany({ postId: { $in: postIds } }).session(session);
      await Post.deleteMany({ userId }).session(session);
      await User.updateMany(
        { $or: [{ following: userId }, { followers: userId }] },
        { $pull: { following: userId, followers: userId } },
        { session },
      );
      await User.deleteOne({ _id: userId }).session(session);
    });

    const filesPendingCleanup = [];
    for (const image of images) {
      const filePath = path.join(
        process.cwd(),
        "uploads",
        "posts",
        path.basename(image.url)
      );

      try {
        await fs.unlink(filePath);
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error("Error deleting image file:", error);
          filesPendingCleanup.push(image.url);
        }
      }
    }
    await invalidatePostsCache();
    return res.status(200).json({
      message: "User successfully deleted!!",
      filesPendingCleanup,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error deleting user" });
  } finally {
    if (session) await session.endSession();
  }
};

const followUser = async (req, res) => {
  try {
    const user = req.user;
    const followingUser = req.followingUser;

    await User.updateOne(
      { _id: user._id },
      {
        $addToSet: {
          following: followingUser._id,
        },
      }
    );

    await User.updateOne(
      { _id: followingUser._id },
      {
        $addToSet: {
          followers: user._id,
        },
      }
    );

    res.status(201).json({message: "User followed successfully.",});
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error following user.",});
  }
};

const unfollowUser = async (req, res) => {
  try {
    const user = req.user;
    const followingUser = req.followingUser;

    await User.updateOne(
      { _id: user._id },
      {
        $pull: {
          following: followingUser._id,
        },
      }
    );

    await User.updateOne(
      { _id: followingUser._id },
      {
        $pull: {
          followers: user._id,
        },
      }
    );

    res.status(200).json({message: "User unfollowed successfully.",});
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error unfollowing user.",});
  }
};

const getFollowing = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("following","nickName email");

    res.status(200).json(user.following);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error getting followed users.",});
  }
};

const getFollowers = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "followers",
      "nickName email"
    );

    res.status(200).json(user.followers);
  } catch (error) {
    console.error(error);
    res.status(500).json({message: "Error getting followers.",});
  }
};

const loginUser = async (req, res) => {
  try {
    const { nickName, password } = req.body;

    if (!nickName?.trim() || !password) {
      return res.status(400).json({
        message: "Ingresá el nombre de usuario y la contraseña.",
      });
    }

    const nombreBuscado = nickName
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const user = await User.findOne({
      nickName: { $regex: `^${nombreBuscado}$`, $options: "i" },
    }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "El nombre de usuario o la contraseña son incorrectos.",
      });
    }

    return res.status(200).json({
      user: {
        _id: user._id,
        nickName: user.nickName,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error al iniciar sesión.",
    });
  }
};

module.exports = {
  createUser,
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  followUser,
  unfollowUser,
  getFollowing,
  getFollowers,
  loginUser,
};
