/**
 * One-time (safe to re-run) upgrade for the admin console:
 *
 *  1. Moves admin and staff accounts out of the customer User table into
 *     AdminUser (ADMIN -> OWNER, STAFF -> STAFF), keeping their passwords.
 *     The old User rows become plain customer accounts, so the customer login
 *     can no longer open the admin console.
 *  2. Creates an Owner account if there is none (password from
 *     SEED_ADMIN_PASSWORD, or a random one printed once).
 *  3. Adds the built-in product parameters (fabric, colour, zari, ...).
 *  4. Adds the original five homepage product rows.
 *
 * Run after `npx prisma db push`:   npm run db:upgrade-admin
 */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();

const BUILT_IN_ATTRIBUTES = [
  { key: 'fabric', label: 'Fabric', showOnCard: false },
  { key: 'color', label: 'Colour', showOnCard: false },
  { key: 'zariType', label: 'Zari', showOnCard: false },
  { key: 'borderType', label: 'Border', showOnCard: false },
  { key: 'palluDetails', label: 'Pallu', showOnCard: false },
  { key: 'weaveType', label: 'Weave', showOnCard: false },
  { key: 'occasion', label: 'Occasion', showOnCard: false },
];

// Keep in sync with DEFAULT_COLLECTIONS in src/lib/homeCollections.ts.
const DEFAULT_COLLECTIONS = [
  { key: 'new-arrivals', title: 'New Arrivals', rule: 'NEWEST', ruleValue: null, viewAllHref: '/shop?sort=newest' },
  { key: 'best-sellers', title: 'Best Sellers', rule: 'BESTSELLER', ruleValue: null, viewAllHref: '/shop?sort=bestseller' },
  { key: 'row-sarees', title: 'Silk & Cotton Sarees', rule: 'CATEGORY', ruleValue: 'sarees', viewAllHref: '/collections/sarees' },
  { key: 'row-bridal', title: 'The Bridal Collection', rule: 'CATEGORY', ruleValue: 'bridal-wear', viewAllHref: '/collections/bridal-wear' },
  { key: 'row-salwar', title: 'Salwar Suits & Anarkalis', rule: 'CATEGORY', ruleValue: 'salwar-suits', viewAllHref: '/collections/salwar-suits' },
];

async function migrateAdmins() {
  const legacy = await prisma.user.findMany({ where: { role: { in: ['ADMIN', 'STAFF'] } } });
  for (const user of legacy) {
    const exists = await prisma.adminUser.findUnique({ where: { email: user.email } });
    if (!exists) {
      await prisma.adminUser.create({
        data: {
          email: user.email,
          name: user.name,
          passwordHash: user.passwordHash,
          role: user.role === 'ADMIN' ? 'OWNER' : 'STAFF',
          mustChangePassword: user.mustChangePassword,
        },
      });
      console.log(`-> Admin account moved: ${user.email} (${user.role === 'ADMIN' ? 'Owner' : 'Staff'})`);
    }
    await prisma.user.update({ where: { id: user.id }, data: { role: 'CUSTOMER' } });
  }
  if (legacy.length === 0) console.log('-> No admin accounts left in the customer table');
}

async function ensureOwner() {
  if (await prisma.adminUser.count({ where: { role: 'OWNER', isActive: true } })) return;
  const email = (process.env.SEED_ADMIN_EMAIL || 'dhigaafashions@gmail.com').toLowerCase();
  const fromEnv = process.env.SEED_ADMIN_PASSWORD;
  const password = fromEnv || crypto.randomBytes(9).toString('base64url') + '7a';
  await prisma.adminUser.upsert({
    where: { email },
    update: { role: 'OWNER', isActive: true },
    create: {
      email,
      name: 'Store Owner',
      passwordHash: await bcrypt.hash(password, 10),
      role: 'OWNER',
      mustChangePassword: true,
    },
  });
  console.log(
    fromEnv
      ? `-> Owner account ready: ${email} (password from SEED_ADMIN_PASSWORD, must change on first sign-in)`
      : `-> Owner account created: ${email} (temporary password: ${password} — shown once, must change on first sign-in)`
  );
}

async function ensureBuiltInAttributes() {
  for (let i = 0; i < BUILT_IN_ATTRIBUTES.length; i++) {
    const a = BUILT_IN_ATTRIBUTES[i];
    const exists = await prisma.productAttribute.findUnique({ where: { key: a.key } });
    if (exists) continue;
    await prisma.productAttribute.create({
      data: {
        key: a.key,
        label: a.label,
        type: 'TEXT',
        isBuiltIn: true,
        showOnCard: a.showOnCard,
        showOnProductPage: true,
        filterable: false,
        displayOrder: i + 1,
      },
    });
    console.log(`-> Built-in parameter added: ${a.label}`);
  }
}

async function ensureDefaultCollections() {
  if (await prisma.homeCollection.count()) return;
  for (const c of DEFAULT_COLLECTIONS) {
    await prisma.homeCollection.create({ data: { ...c, maxItems: 8 } });
  }
  console.log('-> Original homepage rows added (New Arrivals, Best Sellers, Sarees, Bridal, Salwar)');
}

async function main() {
  console.log('--- Admin console upgrade ---');
  await migrateAdmins();
  await ensureOwner();
  await ensureBuiltInAttributes();
  await ensureDefaultCollections();
  console.log('--- Done ---');
}

if (require.main === module) {
  main()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

module.exports = { ensureBuiltInAttributes, ensureDefaultCollections, prisma };
