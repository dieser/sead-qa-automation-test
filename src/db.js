'use strict';

// In-memory store. Reset between test runs via POST /api/test/reset.

let state = null;

function seed() {
  return {
    users: [
      {
        id: 'u_admin',
        email: 'admin@meridian.test',
        password: 'Admin123!',
        role: 'admin',
        name: 'Dana Okafor',
        phone: '555-0100',
        address: '1 Head Office Way',
        active: true,
      },
      {
        id: 'u_rita',
        email: 'rita@meridian.test',
        password: 'Pharma123!',
        role: 'pharmacist',
        name: 'Rita Alvarez',
        phone: '555-0111',
        address: '22 Branch Road',
        active: true,
        licenceNumber: 'PH-88421',
      },
      {
        id: 'u_omar',
        email: 'omar@meridian.test',
        password: 'Pharma123!',
        role: 'pharmacist',
        name: 'Omar Haddad',
        phone: '555-0112',
        address: '22 Branch Road',
        active: false, // left the company last month
        licenceNumber: 'PH-71190',
      },
      {
        id: 'u_john',
        email: 'john@example.com',
        password: 'Customer1!',
        role: 'customer',
        name: 'John Bell',
        phone: '555-0200',
        address: '10 Rosewood Ave',
        active: true,
      },
      {
        id: 'u_maya',
        email: 'maya@example.com',
        password: 'Customer1!',
        role: 'customer',
        name: 'Maya Iqbal',
        phone: '555-0201',
        address: '48 Cedar Street',
        active: true,
      },
    ],

    products: [
      { id: 'p_para', name: 'Paracetamol 500mg', category: 'otc', requiresPrescription: false, price: 4.99, stock: 50 },
      { id: 'p_amox', name: 'Amoxicillin 250mg', category: 'medicine', requiresPrescription: true, price: 12.5, stock: 8 },
      { id: 'p_cod', name: 'Codeine Linctus 100ml', category: 'controlled', requiresPrescription: true, price: 18.0, stock: 3 },
      { id: 'p_vitd', name: 'Vitamin D 1000IU', category: 'supplement', requiresPrescription: false, price: 7.25, stock: 0 },
      { id: 'p_insulin', name: 'Insulin Pen (5 pack)', category: 'medicine', requiresPrescription: true, price: 45.0, stock: 2 },
    ],

    prescriptions: [
      { id: 'rx_1001', patientId: 'u_john', productId: 'p_amox', status: 'valid', expiresAt: '2027-01-01' },
      { id: 'rx_1002', patientId: 'u_john', productId: 'p_cod', status: 'expired', expiresAt: '2024-03-01' },
      { id: 'rx_1003', patientId: 'u_maya', productId: 'p_insulin', status: 'valid', expiresAt: '2027-06-01' },
    ],

    orders: [],
    auditLog: [],
    sessions: new Map(), // token -> userId
    orderCounter: 0,
  };
}

function db() {
  if (!state) state = seed();
  return state;
}

function reset() {
  state = seed();
}

module.exports = { db, reset };
