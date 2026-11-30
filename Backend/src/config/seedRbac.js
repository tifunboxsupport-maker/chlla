import { Permission, Role } from "../models/index.js";

const INITIAL_PERMISSIONS = [
  { module: "users", action: "read", code: "users.read", description: "View users" },
  { module: "users", action: "create", code: "users.create", description: "Create users" },
  { module: "users", action: "update", code: "users.update", description: "Update user status or details" },
  { module: "users", action: "delete", code: "users.delete", description: "Soft-delete users" },
  { module: "roles", action: "read", code: "roles.read", description: "View roles and permissions" },
  { module: "roles", action: "manage", code: "roles.manage", description: "Create and update roles" },
  { module: "permissions", action: "manage", code: "permissions.manage", description: "Create permissions and assign to roles" },
  { module: "audit", action: "read", code: "audit.read", description: "View activity logs" },
  { module: "customers", action: "read", code: "customers.read", description: "View customer profiles" },
  { module: "customers", action: "manage", code: "customers.manage", description: "Manage customer profiles" },
  { module: "support", action: "read", code: "support.read", description: "View customer support tickets" },
  { module: "support", action: "manage", code: "support.manage", description: "Manage and reply to customer support tickets" },
  { module: "notifications", action: "read", code: "notifications.read", description: "View notifications, templates, and communication logs" },
  { module: "notifications", action: "manage", code: "notifications.manage", description: "Send notifications, manage templates, and retry deliveries" },
  { module: "reviews", action: "read", code: "reviews.read", description: "View customer reviews and moderation queues" },
  { module: "reviews", action: "manage", code: "reviews.manage", description: "Moderate reviews and publish official admin responses" },
  { module: "suppliers", action: "read", code: "suppliers.read", description: "View supplier profiles" },
  { module: "suppliers", action: "manage", code: "suppliers.manage", description: "Manage supplier profiles" },
  { module: "suppliers", action: "verify", code: "suppliers.verify", description: "Verify, approve, reject or suspend suppliers" },
  { module: "drivers", action: "read", code: "drivers.read", description: "View driver profiles" },
  { module: "drivers", action: "manage", code: "drivers.manage", description: "Manage driver profiles" },
  { module: "drivers", action: "verify", code: "drivers.verify", description: "Verify, reject or suspend drivers" },
  { module: "b2b", action: "read", code: "b2b.read", description: "View B2B accounts" },
  { module: "b2b", action: "manage", code: "b2b.manage", description: "Manage B2B accounts and credit limits" },
  { module: "b2b", action: "verify", code: "b2b.verify", description: "Verify, approve, reject or suspend B2B accounts" },
  { module: "bookings", action: "read", code: "bookings.read", description: "View bookings" },
  { module: "bookings", action: "manage", code: "bookings.manage", description: "Manage and update bookings" },
  { module: "vehicles", action: "read", code: "vehicles.read", description: "View vehicles and fleet" },
  { module: "vehicles", action: "manage", code: "vehicles.manage", description: "Manage vehicles and fleet" },
  { module: "vehicles", action: "verify", code: "vehicles.verify", description: "Verify, approve or reject vehicles" },
  { module: "pricing", action: "read", code: "pricing.read", description: "View vehicle pricing rules and history" },
  { module: "pricing", action: "manage", code: "pricing.manage", description: "Create, update and approve vehicle pricing" },
  { module: "hotels", action: "read", code: "hotels.read", description: "View hotels and rooms" },
  { module: "hotels", action: "manage", code: "hotels.manage", description: "Manage hotels and rooms" },
  { module: "hotels", action: "verify", code: "hotels.verify", description: "Approve, reject or suspend hotels" },
  { module: "tours", action: "read", code: "tours.read", description: "View tour packages" },
  { module: "tours", action: "manage", code: "tours.manage", description: "Manage tour packages and itineraries" },
  { module: "tours", action: "verify", code: "tours.verify", description: "Approve, reject or publish tour packages" },
  { module: "payments", action: "read", code: "payments.read", description: "View payments" },
  { module: "payments", action: "manage", code: "payments.manage", description: "Manage payments" },
  { module: "refunds", action: "manage", code: "refunds.manage", description: "Manage and process refunds" },
  { module: "marketing", action: "manage", code: "marketing.manage", description: "Manage coupons, SEO and promotions" },
  { module: "reports", action: "read", code: "reports.read", description: "View analytics and reports" },
  { module: "settings", action: "manage", code: "settings.manage", description: "Manage system settings" },
];

const ALL_PERMISSION_CODES = INITIAL_PERMISSIONS.map((p) => p.code);

const INITIAL_ROLES = [
  {
    name: "SUPER_ADMIN",
    description: "Full system access across all modules",
    permissionCodes: ALL_PERMISSION_CODES,
    isSystem: true,
    isActive: true,
  },
  {
    name: "BOOKING_MANAGER",
    description: "Manage customer and B2B bookings",
    permissionCodes: ["bookings.read", "bookings.manage", "users.read", "customers.read"],
    isSystem: true,
    isActive: true,
  },
  {
    name: "FLEET_MANAGER",
    description: "Manage vehicles, fleet categories, and drivers",
    permissionCodes: [
      "vehicles.read",
      "vehicles.manage",
      "vehicles.verify",
      "pricing.read",
      "pricing.manage",
      "drivers.read",
      "drivers.manage",
      "suppliers.read",
      "bookings.read",
    ],
    isSystem: true,
    isActive: true,
  },
  {
    name: "HOTEL_MANAGER",
    description: "Manage hotels, rooms, and availability",
    permissionCodes: ["hotels.read", "hotels.manage", "hotels.verify", "suppliers.read", "bookings.read"],
    isSystem: true,
    isActive: true,
  },
  {
    name: "TOUR_MANAGER",
    description: "Manage tour packages, destinations, and itineraries",
    permissionCodes: ["tours.read", "tours.manage", "tours.verify", "suppliers.read", "bookings.read"],
    isSystem: true,
    isActive: true,
  },
  {
    name: "FINANCE_MANAGER",
    description: "Manage payments, refunds, and financial reports",
    permissionCodes: [
      "payments.read",
      "payments.manage",
      "refunds.manage",
      "reports.read",
      "bookings.read",
    ],
    isSystem: true,
    isActive: true,
  },
  {
    name: "B2B_MANAGER",
    description: "Manage B2B agencies, corporate accounts, and credit limits",
    permissionCodes: [
      "b2b.read",
      "b2b.manage",
      "b2b.verify",
      "customers.read",
      "users.read",
      "bookings.read",
      "reports.read",
    ],
    isSystem: true,
    isActive: true,
  },
  {
    name: "MARKETING_MANAGER",
    description: "Manage promotions, coupons, and SEO",
    permissionCodes: ["marketing.manage", "reports.read"],
    isSystem: true,
    isActive: true,
  },
  {
    name: "SUPPORT_MANAGER",
    description: "Manage customer support, enquiries, and booking assistance",
    permissionCodes: ["users.read", "customers.read", "bookings.read", "tours.read", "support.read", "support.manage", "notifications.read", "notifications.manage", "reviews.read", "reviews.manage"],
    isSystem: true,
    isActive: true,
  },
  {
    name: "BOOKING_MANAGER",
    description: "Centralized booking operations, allocations, holds, and cancellations",
    permissionCodes: [
      "bookings.read",
      "bookings.manage",
      "vehicles.read",
      "drivers.read",
      "tours.read",
      "customers.read",
      "payments.read",
      "audit.read",
    ],
    isSystem: true,
    isActive: true,
  },
  {
    name: "CUSTOMER",
    description: "Standard B2C customer role",
    permissionCodes: [],
    isSystem: true,
    isActive: true,
  },
];

export const seedRbac = async () => {
  for (const perm of INITIAL_PERMISSIONS) {
    await Permission.updateOne(
      { code: perm.code },
      { $setOnInsert: perm },
      { upsert: true }
    );
  }

  for (const role of INITIAL_ROLES) {
    if (role.name === "SUPER_ADMIN") {
      await Role.updateOne(
        { name: role.name },
        {
          $set: {
            permissionCodes: ALL_PERMISSION_CODES,
            isSystem: true,
            isActive: true,
          },
          $setOnInsert: {
            name: role.name,
            description: role.description,
          },
        },
        { upsert: true }
      );
    } else {
      await Role.updateOne(
        { name: role.name },
        { $setOnInsert: role },
        { upsert: true }
      );
    }
  }
};
