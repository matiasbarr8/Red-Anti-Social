const { Comment } = require("../models");

const createComment = async (req, res) => {
  try {
    const { content, userId, postId } = req.body;

    const comment = await Comment.create({
      content,
      userId,
      postId,
    });

    res.status(201).json({ message: "Successfully created comment!!", comment, });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error creating comment.", });
  }
};

const deleteComment = async (req, res) => {
  try {
    await req.comment.deleteOne();
    res.status(200).json({ message: "Comment successfully deleted!!", });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error deleting comment.", });
  }
};

const getComments = async (req, res) => {
  try {
    const comments = await Comment.find().select("content userId postId");
    res.status(200).json(comments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting comments.", });
  }
};

const getComment = async (req, res) => {
  res.status(200).json(req.comment);
};

const getCommentsByPost = async (req, res) => {
  try {
    const { postId } = req.params;

    const comments = await Comment.find({ postId })
      .select("content userId postId createdAt")
      .populate("userId", "nickName");

    res.status(200).json(comments.filter((comment) => comment.isVisible));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting comments by post.", });
  }
};

module.exports = {
  createComment,
  deleteComment,
  getComment,
  getComments,
  getCommentsByPost,
};
