const { Router } = require("express");
const router = Router();
const tagController = require("../controllers/tagControllers");
const validateId = require("../middlewares/validateId");
const validateTag = require("../middlewares/validateTag");
const searchTagById = require("../middlewares/searchTagById");
const searchTagByName = require("../middlewares/searchTagByName");

/*
crear un tag.
no contemplamos para el mvp que se puede modificar un tag.
consultar tags.
consultar un tag.
eliminar un tag.
*/

router.post('/', validateTag, searchTagByName, tagController.createTag);
router.get('/', tagController.getTags);
router.get('/:id', validateId, searchTagById, tagController.getTag);
router.delete('/:id', validateId, searchTagById, tagController.deleteTag);

module.exports = router;
