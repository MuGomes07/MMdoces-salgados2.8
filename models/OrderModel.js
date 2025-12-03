// models/OrderModel.js
const db = require('../config/db');

const Order = {
  create: (userId, total, delivery_type, address, callback) => {
    const sql = `INSERT INTO orders (user_id, total, delivery_type, address) VALUES (?, ?, ?, ?)`;
    db.query(sql, [userId, total, delivery_type, address], callback);
  },
  getAllWithDetails: (callback) => {
    const sql = `
      SELECT o.*, u.nome as cliente_nome, u.phone
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
    `;
    db.query(sql, callback);
  },
  getItemsByOrderId: (orderId, callback) => {
    const sql = `
      SELECT oi.*, p.nome as produto_nome
      FROM order_items oi
      JOIN produtos p ON oi.produto_id = p.id
      WHERE oi.order_id = ?
    `;
    db.query(sql, [orderId], callback);
  },
  updateStatus: (orderId, status, callback) => {
    db.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId], callback);
  },

  getByUserId: (userId, callback) => {
    db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [userId], callback);
  }
};

const OrderItem = {
  createMultiple: (items, callback) => {
    const values = items.map(i => [i.order_id, i.produto_id, i.quantidade, i.preco_unitario]);
    db.query('INSERT INTO order_items (order_id, produto_id, quantidade, preco_unitario) VALUES ?', [values], callback);
  },
};

module.exports = { Order, OrderItem };