import bcrypt from "bcryptjs";
import { createInterface } from "node:readline";
import dotenv from "dotenv";
import { connectDB, closeDB } from "../config/db.js";
import { Admin } from "../models/Admin.js";

dotenv.config();

function ask(question) {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    prompt.question(question, (answer) => {
      prompt.close();
      resolve(answer);
    });
  });
}

function askHidden(question) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    throw new Error("Run this command from an interactive terminal so the password can stay hidden.");
  }

  return new Promise((resolve, reject) => {
    let value = "";
    let finished = false;
    process.stdout.write(question);
    process.stdin.setEncoding("utf8");
    process.stdin.setRawMode(true);
    process.stdin.resume();

    const finish = (error) => {
      if (finished) return;
      finished = true;
      process.stdin.off("data", onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    };

    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === "\u0003" || character === "\u0004") {
          finish(new Error("Password reset cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
        } else if (!/[\u0000-\u001f\u007f]/.test(character)) {
          value += character;
        }
      }
    };

    process.stdin.on("data", onData);
  });
}

async function resetAdminPassword() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("Run this command from an interactive terminal.");
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI is not configured.");

  let databaseHost;
  try {
    databaseHost = new URL(mongoUri).hostname;
  } catch {
    throw new Error("MONGODB_URI is invalid.");
  }

  console.log(`Target database host: ${databaseHost}`);
  const confirmation = await ask('Type "RESET" to continue: ');
  if (confirmation !== "RESET") {
    console.log("Password reset cancelled.");
    return;
  }

  const emailInput = await ask("Admin email [admin@nova.com]: ");
  const email = (emailInput.trim() || "admin@nova.com").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid admin email address.");
  }

  await connectDB();
  try {
    const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const admin = await Admin.findOne({ email: new RegExp(`^${escapedEmail}$`, "i") });
    if (!admin) throw new Error(`No admin account was found for ${email}.`);

    const password = await askHidden("New password (minimum 12 characters): ");
    const confirmationPassword = await askHidden("Confirm new password: ");
    if (password.length < 12) throw new Error("Password must be at least 12 characters.");
    if (Buffer.byteLength(password, "utf8") > 72) throw new Error("Password must be 72 UTF-8 bytes or less.");
    if (password !== confirmationPassword) throw new Error("Passwords do not match.");

    admin.password_hash = await bcrypt.hash(password, 12);
    await admin.save();
    console.log(`Admin password reset for ${email}. The password was not displayed or logged.`);
  } finally {
    await closeDB();
  }
}

resetAdminPassword().catch((error) => {
  console.error(error.message || "Admin password reset failed.");
  process.exitCode = 1;
});
