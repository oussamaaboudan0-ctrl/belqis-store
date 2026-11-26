/**
 * Seeds the initial admin account (from environment variables), the store settings
 * document and syncs all MongoDB indexes.
 *
 *   npm run seed                      -> creates the admin if missing
 *   npm run seed -- --reset-password  -> also resets the admin password from ADMIN_PASSWORD
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../lib/mongodb';
import Admin from '../models/Admin';
import Category from '../models/Category';
import Customer from '../models/Customer';
import Order from '../models/Order';
import Product from '../models/Product';
import Review from '../models/Review';
import StoreSettings from '../models/StoreSettings';
import Subscriber from '../models/Subscriber';

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be defined in your environment (.env.local).');
  }
  if (password.length < 10) throw new Error('ADMIN_PASSWORD must contain at least 10 characters.');

  await connectDB();

  for (const model of [Admin, Category, Customer, Order, Product, Review, StoreSettings, Subscriber]) {
    await model.syncIndexes();
  }
  console.log('✔ Indexes synchronised');

  const existing = await Admin.findOne({ email });
  const resetPassword = process.argv.includes('--reset-password');
  if (!existing) {
    await Admin.create({ email, name: 'Admin', passwordHash: await bcrypt.hash(password, 12) });
    console.log(`✔ Admin created: ${email}`);
  } else if (resetPassword) {
    existing.passwordHash = await bcrypt.hash(password, 12);
    existing.failedAttempts = 0;
    existing.lockUntil = undefined;
    await existing.save();
    console.log(`✔ Admin password reset: ${email}`);
  } else {
    console.log(`• Admin already exists: ${email} (use --reset-password to change the password)`);
  }

  if (!(await StoreSettings.exists({ key: 'main' }))) {
    await StoreSettings.create({ key: 'main' });
  }
  console.log('✔ Store settings ready');
}

main()
  .catch((err) => {
    console.error('✘ Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
