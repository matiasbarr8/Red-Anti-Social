const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yaml");

require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;

app.use(express.json());

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

const cors = require("cors");

app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

const routerComments = require("./routes/commentRoutes");
const routerPostImages = require("./routes/postImagesRoutes");
const routerPosts = require("./routes/postRoutes");
const routerTags = require("./routes/tagRoutes");
const routerUsers = require("./routes/userRoutes");

app.use("/comments", routerComments);
app.use("/postImages", routerPostImages);
app.use("/posts", routerPosts);
app.use("/tags", routerTags);
app.use("/users", routerUsers);

const swaggerFile = fs.readFileSync(
  path.join(__dirname, "docs", "swagger.yaml"),
  "utf8",
);

const swaggerDocument = YAML.parse(swaggerFile);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const { connectRedis } = require("./config/redis");

const startServer = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    const { User, Tag } = require("./models");
    await Promise.all([User.createIndexes(), Tag.createIndexes()]);
    console.log("Conexión establecida con MongoDB");
    try {
      await connectRedis();
      console.log("Conexión establecida con Redis");
    } catch (error) {
      console.error(
        "Redis no está disponible. La API continuará sin caché:",
        error.message,
      );
    }

    app.listen(PORT, () => {
      console.log(`API corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Error al iniciar la API:", error.message);
    process.exit(1);
  }
};

startServer();
