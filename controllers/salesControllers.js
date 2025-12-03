// controllers/salesControllers.js
const { Order, OrderItem } = require('../models/OrderModel');

exports.addToCart = (req, res) => {
  if (!req.session.cart) req.session.cart = [];
  const { id, nome, preco } = req.body;
  const item = req.session.cart.find(i => i.id == id);
  if (item) item.quantidade++;
  else req.session.cart.push({ id, nome, preco: parseFloat(preco), quantidade: 1 });
  res.json({ success: true, totalItens: req.session.cart.length });
};

exports.getCart = (req, res) => {
  const cart = req.session.cart || [];
  const total = cart.reduce((s, i) => s + i.preco * i.quantidade, 0);
  res.render('carrinho', { cart, total });
};

exports.checkout = (req, res) => {
  const { delivery_type, address } = req.body;
  const cart = req.session.cart || [];
  if (cart.length === 0) return res.redirect('/');

  const total = cart.reduce((s, i) => s + i.preco * i.quantidade, 0);

  Order.create(req.session.user.id, total, delivery_type, address, (err, result) => {
    const orderId = result.insertId;

    const items = cart.map(item => ({
      order_id: orderId,
      produto_id: item.id,
      quantidade: item.quantidade,
      preco_unitario: item.preco
    }));

    OrderItem.createMultiple(items, () => {
      res.render('pedido-confirmado', { orderId, total, pixKey: 'm.marlimonte@gmail.com' });
    });
  });
};