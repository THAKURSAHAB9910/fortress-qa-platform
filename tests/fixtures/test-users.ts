export const TEST_USERS = {
  superAdmin: {
    email: 'superadmin@fortressqa.dev',
    password: 'SuperPassword123!',
    role: 'super_admin',
    name: 'Vishesh (Super Admin)',
    organizationId: null,
  },
  apexAdmin: {
    email: 'admin@apexcapital.com',
    password: 'ApexPassword123!',
    role: 'org_admin',
    name: 'Alice Apex (Org Admin)',
    organizationId: 'a0000000-0000-0000-0000-000000000001',
    organizationName: 'Apex Capital Management',
  },
  apexUser: {
    email: 'user@apexcapital.com',
    password: 'ApexUser123!',
    role: 'standard_user',
    name: 'Sam Standard (Apex Staff)',
    organizationId: 'a0000000-0000-0000-0000-000000000001',
    organizationName: 'Apex Capital Management',
  },
  apexAuditor: {
    email: 'auditor@apexcapital.com',
    password: 'ApexAuditor123!',
    role: 'read_only_user',
    name: 'Rachel Readonly (Apex Auditor)',
    organizationId: 'a0000000-0000-0000-0000-000000000001',
    organizationName: 'Apex Capital Management',
  },
  beaconAdmin: {
    email: 'admin@beaconglobal.com',
    password: 'BeaconPassword123!',
    role: 'org_admin',
    name: 'Bob Beacon (Org Admin)',
    organizationId: 'b0000000-0000-0000-0000-000000000002',
    organizationName: 'Beacon Global Ventures',
  },
  beaconUser: {
    email: 'user@beaconglobal.com',
    password: 'BeaconUser123!',
    role: 'standard_user',
    name: 'Brian Beacon (Beacon Staff)',
    organizationId: 'b0000000-0000-0000-0000-000000000002',
    organizationName: 'Beacon Global Ventures',
  },
};

export const ORG_IDS = {
  apex: 'a0000000-0000-0000-0000-000000000001',
  beacon: 'b0000000-0000-0000-0000-000000000002',
};

export const SEEDED_RECORDS = {
  apexFinancial1: 'f0000000-0000-0000-0000-000000000001',
  beaconFinancial1: 'f0000000-0000-0000-0000-000000000003',
  apexReport1: 'e0000000-0000-0000-0000-000000000001',
  beaconReport1: 'e0000000-0000-0000-0000-000000000002',
};
