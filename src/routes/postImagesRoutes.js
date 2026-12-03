const { Router } = require("express");
const router = Router();
const postImageController = require("../controllers/postImagesControllers");
const validateId = require("../middlewares/validateId");
const validatePostImage = require("../middlewares/validatePostImage");
const searchPostImagePost = require("../middlewares/searchPostImagePost");
const searchPostImageById = require("../middlewares/searchPostImageById");
const validateImageFile = require("../middlewares/validateImageFile");
const searchPostById = require("../middlewares/searchPostById");

const upload = require("../middlewares/upload");

/*
crea un postImage.
no contemplamos para el mvp que se puede modificar un postImage.
consultar postImages.
consultar un postImage.
eliminar un postImage.
*/

router.post("/", upload.single("imagen"), upload.handleError, validateImageFile, validatePostImage, searchPostImagePost, postImageController.createPostImage,);
router.get("/", postImageController.getPostImages);
router.get("/:id", validateId, searchPostImageById, postImageController.getPostImage,);
router.delete("/:id", validateId, searchPostImageById, postImageController.deletePostImage,);

/* Agregamos este endpoint para el 2do TP de CIU */
router.get("/post/:postId", validateId, searchPostById, postImageController.getPostImagesByPost);

module.exports = router;
