const { Router } = require("express");
const router = Router();
const userController = require("../controllers/userControllers");
const validateId = require("../middlewares/validateId");
const validateUser = require("../middlewares/validateUser");
const searchUserById = require("../middlewares/searchUserById");
const searchUserByEmail = require("../middlewares/searchUserByEmail");
const validateUpdateUser = require("../middlewares/validateUpdateUser");
const validateFollowIds = require("../middlewares/validateFollowIds");
const searchFollowUsers = require("../middlewares/searchFollowUsers");
const validateFollowRelationship = require("../middlewares/validateFollowRelationship");

/*
crear un usuario (post).
obtener usuarios (get).
obtener usuario (get).
actualizar un usuario (patch).
eliminar un usuario (delete).
*/

router.post("/", validateUser, searchUserByEmail, userController.createUser);
router.get("/", userController.getUsers);
router.get("/:id", validateId, searchUserById, userController.getUser);
router.patch("/:id",validateId,searchUserById,validateUpdateUser,searchUserByEmail,userController.updateUser,);
router.delete("/:id", validateId, searchUserById, userController.deleteUser);

router.post("/:id/follow/:targetId",validateFollowIds,searchFollowUsers,validateFollowRelationship,userController.followUser);
router.delete("/:id/follow/:targetId",validateFollowIds,searchFollowUsers,validateFollowRelationship,userController.unfollowUser);

router.get("/:id/following",validateId,searchUserById,userController.getFollowing,);
router.get("/:id/followers",validateId,searchUserById,userController.getFollowers,);

router.post("/login", userController.loginUser);

module.exports = router;
