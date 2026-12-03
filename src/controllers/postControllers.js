const { Post, Comment, PostImages } = require("../models");
const fs = require("fs/promises");
const path = require("path");
const { invalidatePostsCache } = require("../config/redis");
const mongoose = require("mongoose");

const createPost = async (req, res) => {
  try {
    const { description, userId } = req.body;
    const tags = req.tags;
    const post = await Post.create({
      description,
      userId,
      tags: tags.map((tag) => tag._id),
    });

    await invalidatePostsCache();

    return res
      .status(201)
      .json({ message: "Post successfully created!", post, tags });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error creating post." });
  }
};

const getPosts = async (req, res) => {
  try {
    const filtro = req.query.userId ? { userId: req.query.userId } : {};

    const posts = await Post.find(filtro)
      .select("description createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .populate("userId", "nickName")
      .populate("tags");

    const postsData = posts.map((post) => ({
      _id: post._id,
      description: post.description,
      createdAt: post.createdAt,
      user: post.userId,
      tags: post.tags,
    }));

    res.status(200).json(postsData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting posts." });
  }
};

const getPost = async (req, res) => {
  try {
    const post = await req.post.populate([
      {
        path: "userId",
        select: "nickName",
      },
      {
        path: "comments",
        select: "content userId postId createdAt",
        populate: {
          path: "userId",
          select: "nickName",
        },
      },
      { path: "tags" },
      {
        path: "images",
        select: "url postId",
      },
    ]);
    const postData = {
      _id: post._id,
      description: post.description,
      createdAt: post.createdAt,
      user: post.userId,
      comments: post.comments.filter((comment) => comment.isVisible),
      tags: post.tags,
      images: post.images,
    };
    return res.status(200).json(postData);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error getting post." });
  }
};

const deletePost = async (req, res) => {
  let session;
  try {
    session = await mongoose.startSession();
    const postId = req.post._id;
    const postImages = await PostImages.find({ postId }).select("url");
    await session.withTransaction(async () => {
      await Comment.deleteMany({ postId }).session(session);
      await PostImages.deleteMany({ postId }).session(session);
      await Post.deleteOne({ _id: postId }).session(session);
    });
    const cleanupErrors = [];
    for (const image of postImages) {
      const filePath = path.join(
        process.cwd(),
        "uploads",
        "posts",
        path.basename(image.url)
      );
      try {
        await fs.unlink(filePath);
      } catch (error) {
        if (error.code !== "ENOENT") cleanupErrors.push(image.url);
      }
    }
    await invalidatePostsCache();
    return res.status(200).json({
      message: "Post successfully deleted.",
      filesPendingCleanup: cleanupErrors,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error deleting post." });
  } finally {
    if (session) await session.endSession();
  }
};

const removeTagFromPost = async (req, res) => {
  try {
    const { tagId } = req.params;
    const result = await Post.updateOne(
      { _id: req.post._id, tags: tagId },
      { $pull: { tags: tagId } },
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({
        message: "The tag is not associated with this post.",
      });
    }

    await invalidatePostsCache();
    return res.status(200).json({
      message: "Tag successfully removed from the post.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error removing tag from the post.",
    });
  }
};

//relaciones

const addTags = async (req, res) => {
  try {
    const tags = req.tags;
    const tagIds = tags.map((tag) => tag._id);

    await Post.updateOne(
      { _id: req.post._id },
      {
        $addToSet: {
          tags: { $each: tagIds },
        },
      },
    );

    await invalidatePostsCache();

    return res
      .status(200)
      .json({ message: "Tags successfully associated with the post.", tags });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: "Error associating tags with the post." });
  }
};

module.exports = {
  createPost,
  getPosts,
  getPost,
  deletePost,
  addTags,
  removeTagFromPost,
};
