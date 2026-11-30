import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const required = ['NSG_BOOTSTRAP_NAME', 'NSG_BOOTSTRAP_EMAIL', 'NSG_BOOTSTRAP_PHONE', 'NSG_BOOTSTRAP_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);

if (missing.length) {
  console.error(`Missing bootstrap environment values: ${missing.join(', ')}`);
  process.exit(1);
}

if (process.env.NSG_BOOTSTRAP_PASSWORD.length < 12) {
  console.error('NSG_BOOTSTRAP_PASSWORD must be at least 12 characters.');
  process.exit(1);
}

try {
  await connectDB();

  const email = process.env.NSG_BOOTSTRAP_EMAIL.trim().toLowerCase();
  const phone = process.env.NSG_BOOTSTRAP_PHONE.trim();
  const passwordHash = await bcrypt.hash(process.env.NSG_BOOTSTRAP_PASSWORD, 12);
  const existingNsg = await User.findOne({ portal: 'nsg' });
  const matchingNsg = await User.findOne({
    portal: 'nsg',
    $or: [{ email }, { phone }],
  });

  if (existingNsg && !matchingNsg) {
    throw new Error('A different NSG administrator already exists. Refusing to overwrite another account.');
  }

  const accountData = {
    fullName: process.env.NSG_BOOTSTRAP_NAME.trim(),
    email,
    phone,
    passwordHash,
    portal: 'nsg',
    role: 'nsg',
    status: 'active',
    mfaEnabled: false,
    regionScope: 'national',
    failedLoginAttempts: 0,
    lockedUntil: null,
    tokenVersion: Number(matchingNsg?.tokenVersion || 0) + 1,
  };

  if (matchingNsg) {
    Object.assign(matchingNsg, accountData);
    await matchingNsg.save();
    console.log('Existing NSG administrator credentials repaired and MFA disabled.');
  } else {
    await User.create(accountData);
    console.log('Initial NSG administrator created.');
  }

  console.log('Remove the NSG_BOOTSTRAP_* environment values after this run.');
} catch (error) {
  console.error(`NSG bootstrap failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
