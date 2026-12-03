const validateImageFile = (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ message: "An image file is required." });
  }

  const buffer = req.file.buffer;

  const isJpeg =
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

  const isPng =
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );

  const isGif =
    buffer.subarray(0, 3).toString() === "GIF";

  const isWebp =
    buffer.subarray(0, 4).toString() === "RIFF" &&
    buffer.subarray(8, 12).toString() === "WEBP";

  if (!isJpeg && !isPng && !isGif && !isWebp) {
    return res.status(400).json({ message: "The file content is not a supported image." });
  }

  req.imageExtension = isJpeg ? ".jpg" : isPng ? ".png" : isGif ? ".gif" : ".webp";

  next();
};

module.exports = validateImageFile;
