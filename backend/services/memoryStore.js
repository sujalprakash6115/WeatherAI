/**
 * Simple in-memory store used when MongoDB is unavailable.
 * Keeps the app fully functional for demos without a database.
 */
const crypto = require('crypto');

let records = [];
let idCounter = 1;

const generateId = () => `mem_${Date.now()}_${idCounter++}_${crypto.randomBytes(4).toString('hex')}`;

const memoryStore = {
  async create(data) {
    const record = {
      _id: generateId(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    records.push(record);
    return record;
  },

  async findAll() {
    return [...records].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  },

  async findById(id) {
    return records.find((r) => r._id === id) || null;
  },

  async update(id, updates) {
    const index = records.findIndex((r) => r._id === id);
    if (index === -1) return null;
    records[index] = {
      ...records[index],
      ...updates,
      updatedAt: new Date(),
    };
    return records[index];
  },

  async delete(id) {
    const index = records.findIndex((r) => r._id === id);
    if (index === -1) return false;
    records.splice(index, 1);
    return true;
  },

  async count() {
    return records.length;
  },

  clear() {
    records = [];
  },
};

module.exports = memoryStore;
