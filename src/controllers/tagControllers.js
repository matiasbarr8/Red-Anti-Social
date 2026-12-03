const { Tag, Post } = require("../models");
const mongoose = require("mongoose");
const { invalidatePostsCache } = require("../config/redis");

const createTag = async (req, res) => {
  try {
    const { name } = req.body;
    const tag = await Tag.create({
      name,
    });
    res.status(201).json({message: "Successfully created tag!!",tag,});
  } catch (error) {
    console.error(error);
    if (error.code === 11000) {
      return res.status(409).json({message: "The tag name is already registered.",});
    }
    res.status(500).json({message: "Error creating tag.",});
  }
};

const getTags = async (req, res) => {
  try {
    const tags = await Tag.find().select("name");
    res.status(200).json(tags);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting Tags.",});
  }
};

const getTag = async (req, res) => {
  res.status(200).json(req.tag);
};

const deleteTag = async (req, res) => {
  let session;
  try {
    session = await mongoose.startSession();
    const tagId = req.tag._id;
    await session.withTransaction(async () => {
      await Post.updateMany(
        { tags: tagId },
        { $pull: { tags: tagId } },
        { session },
      );
      await Tag.deleteOne({ _id: tagId }).session(session);
    });
    await invalidatePostsCache();
    return res.status(200).json({ message: "Tag successfully deleted!!" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error deleting tag." });
  } finally {
    if (session) await session.endSession();
  }
};

module.exports = {
  createTag,
  getTags,
  getTag,
  deleteTag,
};
