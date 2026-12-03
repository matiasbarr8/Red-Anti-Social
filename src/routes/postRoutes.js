const { Router } = require("express");
const router = Router();
const postController = require("../controllers/postControllers");
const validateId = require("../middlewares/validateId");
const validatePost = require("../middlewares/validatePost");
const validatePostTags = require("../middlewares/validatePostTags");
const searchPostUser = require("../middlewares/searchPostUser");
const searchPostTags = require("../middlewares/searchPostTags");
const searchPostById = require("../middlewares/searchPostById");
const cachePosts = require("../middlewares/cachePosts");
const validateTagId = require("../middlewares/validateTagId");

/*
crear un post.
no contemplamos para el mvp que se puede modificar un post.
consultar posts.
consultar un post.
eliminar un post.
*/

router.post('/', validatePost, searchPostUser, searchPostTags, postController.createPost);
router.get('/', cachePosts, postController.getPosts);
router.get('/:id', validateId, searchPostById, postController.getPost);
router.delete('/:id', validateId, searchPostById, postController.deletePost);

//Relaciones
router.post("/:id/tags", validateId, validatePostTags, searchPostById, searchPostTags, postController.addTags);
router.delete("/:id/tags/:tagId", validateId, validateTagId, searchPostById, postController.removeTagFromPost);

module.exports = router;
