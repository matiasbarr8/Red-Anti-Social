const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const bcrypt = require("bcryptjs");
const YAML = require("yaml");
const { User, Comment } = require("../src/models");
const validatePost = require("../src/middlewares/validatePost");
const validateImageFile = require("../src/middlewares/validateImageFile");

test("nickName declara un índice único en el modelo", () => {
  assert.equal(User.schema.path("nickName").options.unique, true);
});

test("el middleware responde 400 si falta el cuerpo del post", () => {
  const req = {};
  const res = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  validatePost(req, res, () => assert.fail("next no debería ejecutarse"));

  assert.equal(res.statusCode, 400);
  assert.match(res.body.error, /description/i);
});

test("isVisible distingue comentarios recientes de comentarios antiguos", () => {
  const recent = new Comment({ createdAt: new Date() });
  const oldDate = new Date();
  oldDate.setMonth(oldDate.getMonth() - 7);
  const old = new Comment({ createdAt: oldDate });

  assert.equal(recent.isVisible, true);
  assert.equal(old.isVisible, false);
});

test("valida el contenido real de una imagen PNG", () => {
  const req = {
    file: {
      mimetype: "image/png",
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    },
  };
  let nextCalled = false;

  validateImageFile(req, {}, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.imageExtension, ".png");
});

test("rechaza contenido que no corresponde a una imagen", () => {
  const req = {
    file: { mimetype: "image/png", buffer: Buffer.from("not an image") },
  };
  const res = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  validateImageFile(req, res, () => assert.fail("next no debería ejecutarse"));

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /content/i);
});

test("bcryptjs permite verificar una contraseña hasheada", async () => {
  const password = "ValidPass2026+";
  const hash = await bcrypt.hash(password, 4);

  assert.notEqual(hash, password);
  assert.equal(await bcrypt.compare(password, hash), true);
  assert.equal(await bcrypt.compare("incorrecta", hash), false);
});

test("Swagger, Compose y la colección Postman tienen formato válido", () => {
  const root = path.resolve(__dirname, "..");
  const swagger = YAML.parse(
    fs.readFileSync(path.join(root, "src/docs/swagger.yaml"), "utf8"),
  );
  const compose = YAML.parse(
    fs.readFileSync(path.join(root, "compose.yaml"), "utf8"),
  );
  const collection = JSON.parse(
    fs.readFileSync(path.join(root, "Red-Anti-Social-Postman_collection.json"), "utf8"),
  );

  assert.ok(swagger.paths["/posts/{id}/tags/{tagId}"].delete);
  assert.ok(swagger.paths["/comments/post/{postId}"].get);
  assert.ok(swagger.paths["/postImages/post/{postId}"].get);
  assert.ok(compose.services.mongodb);
  assert.ok(Array.isArray(collection.item));
});
