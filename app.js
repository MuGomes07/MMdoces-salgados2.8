const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');
const app = express();

// Middlewares e configurações
const authMiddleware = require('./middleware/authMiddleware');
const produtoControllers = require('./controllers/produtoControllers');
const relatorioControllers = require('./controllers/relatorioControllers');
const db = require('./config/db'); // já usado em outros lugares

// Configuração da sessão
app.use(session({
    secret: 'f8YwSGxj6z/rcTIUZo+IoRLKIoByPpROKjB5wdVxU8Q=',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }
}));

// Configurações do Express
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.resolve('./public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// ========================
// ROTAS ORIGINAIS DO PROJETO (100% mantidas)
// ========================
app.get('/', relatorioControllers.getTela);
app.get('/relatorios', relatorioControllers.getRelatorios);
app.get('/cadastro', relatorioControllers.getCadastro);
app.get('/login', relatorioControllers.getLogin);
app.post('/cadastro', relatorioControllers.postCadastro);
app.post('/login', relatorioControllers.postLogin);
app.get('/perfil', authMiddleware, relatorioControllers.getPerfil);
app.get('/financa', relatorioControllers.getFinanca);

app.get('/bolos', relatorioControllers.getBolos);
app.get('/salgados', relatorioControllers.getSalgados);
app.get('/diversos', relatorioControllers.getDiversos);
app.get('/kitfesta', relatorioControllers.getKitfesta);
app.get('/contatos', relatorioControllers.getContatos);

app.get('/add', authMiddleware, (req, res) => res.render('add'));
app.post('/add', authMiddleware, produtoControllers.upload, produtoControllers.addProdutos);

app.get('/edit/:id', authMiddleware, produtoControllers.getProdutosById);
app.post('/edit/:id', authMiddleware, produtoControllers.upload, produtoControllers.updateProdutos);

app.get('/delete/:id', authMiddleware, produtoControllers.getDeleteByProdutos);
app.post('/delete/:id', authMiddleware, produtoControllers.deleteProdutos);

app.get('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/'));
});

// ========================
// NOVA ROTA: FINALIZAR PEDIDO (usada pelo modal do carrinho)
// ========================


app.post('/finalizar-pedido', authMiddleware, (req, res) => {
    if (!req.session.user) {
        req.session.redirectTo = '/finalizar-pedido';
        req.session.mensagem = 'Faça login para concluir a compra.';
        return res.redirect('/login');
    }

    const { items, total, deliveryType = 'retirada', address = '' } = req.body;

    if (!items || items.length === 0) {
        return res.json({ success: false, message: 'Carrinho vazio' });
    }

    const userId = req.session.user.id;

    db.query(
        `INSERT INTO orders (user_id, total, delivery_type, address, status) 
         VALUES (?, ?, ?, ?, 'pendente')`,
        [userId, total, deliveryType, address || null],
        (err, result) => {
            if (err) {
                console.error('Erro ao criar pedido:', err);
                return res.json({ success: false });
            }

            const orderId = result.insertId;

            // 2. Insere os itens
            const values = items.map(item => [
                orderId,
                item.id,
                item.quantity,
                item.price
            ]);

            db.query(
                `INSERT INTO order_items (order_id, produto_id, quantidade, preco_unitario) 
                 VALUES ?`,
                [values],
                (err) => {
                    if (err) console.error('Erro ao salvar itens:', err);

                    // Gera payload PIX com valor real
                    const valorCentavos = Math.round(total * 100).toString().padStart(10, '0');
                    const pixPayload = `00020126580014BR.GOV.BCB.PIX0114m.marlimonte@gmail.com52040000530398654${valorCentavos}5802BR5913M.M Doces6009Campinas62070503***6304`;

                    res.json({
                        success: true,
                        orderId: orderId,
                        pixPayload: pixPayload,
                        total: total
                    });
                }
            );
        }
    );
});



// ========================
// PAINEL DO ADMIN - ÚNICA TELA NOVA
// ========================
app.get('/admin/pedidos', authMiddleware, (req, res) => {
    if (!req.session.user || req.session.user.ifadmin != 1) {
        return res.redirect('/');
    }

    db.query(`
        SELECT o.*, u.name AS cliente_nome, u.phone, u.email
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC
    `, (err, orders) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Erro no servidor');
        }
        res.render('admin-pedidos', { orders });
    });
});

// Atualizar status do pedido
app.post('/admin/pedidos/:id/status', authMiddleware, (req, res) => {
    if (!req.session.user || req.session.user.ifadmin != 1) {
        return res.redirect('/');
    }

    const { status } = req.body;
    const validStatuses = ['pendente','confirmado','preparando','enviado','entregue','cancelado'];

    if (!validStatuses.includes(status)) {
        return res.redirect('/admin/pedidos');
    }

    db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id], () => {
        res.redirect('/admin/pedidos');
    });
});

// ========================
// INICIAR SERVIDOR
// ========================
app.listen(2000, () => {
    console.log('Servidor rodando → http://localhost:2000');
});