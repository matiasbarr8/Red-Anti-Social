const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("The file must be an image."));
    }

    cb(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

upload.handleError = (error, req, res, next) => {
  if (error) {
    return res.status(400).json({ message: error.message });
  }
  next();
};

module.exports = upload;
