const { Router } = require("express");
const router = Router();
const commentController = require("../controllers/commentControllers");
const validateId = require("../middlewares/validateId");
const validateComment = require("../middlewares/validateComment");
const searchCommentUser = require("../middlewares/searchCommentUser");
const searchCommentPost = require("../middlewares/searchCommentPost");
const searchCommentById = require("../middlewares/searchCommentById");
const searchPostById = require("../middlewares/searchPostById");

/*
no contemplamos para el mvp que se puede modificar un comentario.
*/

router.post("/", validateComment, searchCommentUser, searchCommentPost, commentController.createComment);
router.get("/", commentController.getComments);
router.get("/:id", validateId, searchCommentById, commentController.getComment);
router.delete("/:id", validateId, searchCommentById, commentController.deleteComment);

/* Agregamos este endpoint para el 2do TP de CIU */
router.get("/post/:postId", validateId, searchPostById, commentController.getCommentsByPost);

module.exports = router;