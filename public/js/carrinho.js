// Script do carrinho de compras (usa localStorage para persistir itens no navegador)
document.addEventListener('DOMContentLoaded', function() {

// Elementos do DOM usados pelo carrinho
const cartModal = document.getElementById('cart-modal');
const openCartBtn = document.getElementById('open-cart-btn');
const cartItemsContainer = document.getElementById('cart-items');
const cartCount = document.getElementById('cart-count');
const cartTotal = document.getElementById('cart-total');
const finalizePurchaseBtn = document.getElementById('finalize-purchase');
const cartSuccess = document.getElementById('cart-success');
const products = document.querySelectorAll('.btn-comprar');

let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];

openCartBtn.addEventListener('click', () => {
  bootstrap.Modal.getOrCreateInstance(cartModal).show();
});

products.forEach(product => {
  product.addEventListener('click', () => {
    const name = product.dataset.name;
    const price = parseFloat(product.dataset.price);
    if (!name || isNaN(price)) {
      console.error('Erro: Dados do produto inválidos', { name, price });
      return;
    }
    addToCart(name, price);
  });
});

function addToCart(name, price) {
  const existingItem = cartItems.find(item => item.name === name && item.price === price);
  if (existingItem) {
    existingItem.quantity++;
  } else {
    cartItems.push({ name, price, quantity: 1 });
  }
  localStorage.setItem('cartItems', JSON.stringify(cartItems));
  updateCart();
}

function updateCart() {
  cartItemsContainer.innerHTML = '';
  let total = 0;
  let totalItems = 0;

  if (cartItems.length === 0) {
    cartItemsContainer.innerHTML = '<p class="cart-empty">Carrinho vazio</p>';
  } else {
    cartItems.forEach(item => {
      total += item.price * item.quantity;
      totalItems += item.quantity;
      const itemElement = document.createElement('div');
      itemElement.className = 'cart-item d-flex align-items-center justify-content-between mb-2 p-2 border-bottom';
      itemElement.innerHTML = `
        <div class="cart-info d-flex align-items-center flex-grow-1 gap-3">
          <span class="cart-name fw-bold flex-grow-1">${item.name}</span>
          <span class="cart-price text-success">R$ ${item.price.toFixed(2)}</span>
          <input type="number" min="1" value="${item.quantity}" data-name="${item.name}" data-price="${item.price}" inputmode="numeric" pattern="\\d*" class="form-control form-control-sm cart-qty mx-2" style="width: 70px;">
        </div>
        <button class="btn btn-danger btn-sm ms-2" data-name="${item.name}" data-price="${item.price}">Excluir</button>
      `;
      cartItemsContainer.appendChild(itemElement);
    });
  }

  cartCount.textContent = totalItems;
  cartTotal.textContent = `Total: R$ ${total.toFixed(2)}`;

  // Adicionar eventos para os inputs e botões de exclusão
  document.querySelectorAll('.cart-item input').forEach(input => {
    input.addEventListener('change', (e) => {
      e.target.value = e.target.value.toString().replace(/\D/g, '') || '1';
      const name = e.target.dataset.name;
      const price = parseFloat(e.target.dataset.price);
      const item = cartItems.find(item => item.name === name && item.price === price);
      const newQuantity = parseInt(e.target.value) || 1;
      if (newQuantity < 1) {
        cartItems = cartItems.filter(item => !(item.name === name && item.price === price));
      } else {
        item.quantity = newQuantity;
      }
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCart();
    });
  });

  document.querySelectorAll('.cart-item .btn-danger').forEach(button => {
    button.addEventListener('click', (e) => {
      const name = e.target.dataset.name;
      const price = parseFloat(e.target.dataset.price);
      cartItems = cartItems.filter(item => !(item.name === name && item.price === price));
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCart();
    });
  });
}

// --- Mostrar / esconder campo de endereço quando "Entrega" for selecionado ---
const deliveryOptions = document.querySelectorAll('input[name="deliveryOption"]');
const deliveryAddressBlock = document.getElementById('delivery-address');

function toggleAddressBlock() {
  const selected = document.querySelector('input[name="deliveryOption"]:checked')?.value;
  if (selected === 'entrega') {
    deliveryAddressBlock.classList.remove('d-none');
  } else {
    deliveryAddressBlock.classList.add('d-none');
  }
}

// inicializa visibilidade e adiciona listeners aos radios
toggleAddressBlock();
deliveryOptions.forEach(r => r.addEventListener('change', toggleAddressBlock));

// --- Listener de finalização: valida endereço se 'entrega' estiver selecionado ---
finalizePurchaseBtn.addEventListener('click', async () => {
  if (finalizePurchaseBtn.disabled) return; // Evita duplo clique
  finalizePurchaseBtn.disabled = true;
  try {
    const deliveryType = document.querySelector('input[name="deliveryOption"]:checked')?.value || 'retirada';
    let address = '';
    if (deliveryType === 'entrega') {
      const street = document.getElementById('addr-street')?.value.trim();
      const number = document.getElementById('addr-number')?.value.trim();
      if (!street || !number) {
        alert('Por favor informe Rua e Número para entrega.');
        finalizePurchaseBtn.disabled = false;
        return;
      }
      address = `${street}, ${number}`;
    }
    const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const response = await fetch('/finalizar-pedido', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cartItems,
        total,
        deliveryType,
        address
      })
    });
    if (response.redirected) {
      window.location.href = response.url; // Redireciona para login se necessário
      return;
    }
    const result = await response.json();
    if (result.success) {
      cartSuccess.textContent = 'Compra concluída com sucesso!';
      cartSuccess.classList.remove('alert-warning');
      cartSuccess.classList.add('alert-success');
      cartSuccess.classList.remove('d-none');
      cartItems = [];
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCart();
      setTimeout(() => {
        bootstrap.Modal.getOrCreateInstance(cartModal).hide();
        cartSuccess.classList.add('d-none');
      }, 3000);
    }
  } catch (err) {
    alert('Erro ao finalizar pedido. Tente novamente.');
  } finally {
    finalizePurchaseBtn.disabled = false;
  }
})});