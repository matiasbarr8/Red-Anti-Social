const fs = require("fs/promises");
const path = require("path");
const { PostImages } = require("../models");

const createPostImage = async (req, res) => {
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${req.imageExtension}`;
  const directory = path.join(process.cwd(), "uploads", "posts");
  const filePath = path.join(directory, filename);

  try {
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(filePath, req.file.buffer);
    const postImage = await PostImages.create({
      url: `/uploads/posts/${filename}`,
      postId: req.body.postId,
    });
    return res.status(201).json({
      message: "Successfully created postImage!!",
      postImage,
    });
  } catch (error) {
    try {
      await fs.unlink(filePath);
    } catch (cleanupError) {
      if (cleanupError.code !== "ENOENT") {
        console.error("Could not remove rejected upload:", cleanupError);
      }
    }
    console.error(error);
    return res.status(500).json({ message: "Error creating postImage." });
  }
};

const getPostImages = async (req, res) => {
  try {
    const postImages = await PostImages.find().select("url postId");
    res.status(200).json(postImages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting postImages.", });
  }
};

const getPostImage = async (req, res) => {
  res.status(200).json(req.postImage);
};

const deletePostImage = async (req, res) => {
  try {
    const archivo = path.join(
      process.cwd(),
      "uploads",
      "posts",
      path.basename(req.postImage.url)
    );
    await req.postImage.deleteOne();

    try {
      await fs.unlink(archivo);
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Error deleting image file:", error);
      }
    }

    res.status(200).json({ message: "PostImage successfully deleted!!", });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error deleting postImage.", });
  }
};

const getPostImagesByPost = async (req, res) => {
  try {
    const { postId } = req.params;

    const images = await PostImages.find({ postId }).select("url postId");

    res.status(200).json(images);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting postImages by post.", });
  }
};

module.exports = {
  createPostImage,
  getPostImages,
  getPostImage,
  deletePostImage,
  getPostImagesByPost,
};
