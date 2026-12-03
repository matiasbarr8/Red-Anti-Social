require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { User } = require("../src/models");

const migratePasswords = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const users = await User.find().select("+password");
    let updated = 0;

    for (const user of users) {
      if (user.password.startsWith("$2")) continue;
      user.password = await bcrypt.hash(user.password, 10);
      await user.save();
      updated += 1;
    }

    console.log(`Contraseñas convertidas: ${updated}`);
  } catch (error) {
    console.error("No se pudieron convertir las contraseñas:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

migratePasswords();
