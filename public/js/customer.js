const { createApp, computed, onMounted, ref } = Vue;

async function api(method, url, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const json = await res.json().catch(() => ({ code: res.status, message: res.statusText }));
  if (!res.ok || json.code !== 0) {
    throw new Error(json.message || '请求失败');
  }
  return json.data;
}

createApp({
  setup() {
    const tables = ref([]);
    const categories = ref([]);
    const dishes = ref([]);
    const activeCategoryId = ref(0);
    const selectedTableId = ref(0);
    const cart = ref({});
    const remark = ref('');
    const submitting = ref(false);
    const lastOrder = ref(null);

    async function loadAll() {
      const [t, c, d] = await Promise.all([
        api('GET', '/api/tables'),
        api('GET', '/api/categories'),
        api('GET', '/api/dishes?status=1')
      ]);
      tables.value = t;
      categories.value = c;
      dishes.value = d;
      if (tables.value.length > 0) {
        const free = tables.value.find((x) => x.status === 0);
        selectedTableId.value = free ? free.id : tables.value[0].id;
      }
    }

    const filteredDishes = computed(() => {
      if (activeCategoryId.value === 0) return dishes.value;
      return dishes.value.filter((d) => d.category_id === activeCategoryId.value);
    });

    const cartList = computed(() =>
      Object.values(cart.value).map((it) => ({
        dish_id: it.id,
        name: it.name,
        price: it.price,
        quantity: it.quantity
      }))
    );

    const totalAmount = computed(() =>
      cartList.value.reduce((sum, it) => sum + it.price * it.quantity, 0)
    );

    function increment(dish) {
      const id = dish.dish_id || dish.id;
      const original = dishes.value.find((d) => d.id === id) || dish;
      if (!cart.value[id]) {
        cart.value[id] = {
          id,
          name: original.name,
          price: Number(original.price),
          quantity: 0
        };
      }
      cart.value[id].quantity += 1;
    }

    function decrement(dish) {
      const id = dish.dish_id || dish.id;
      const item = cart.value[id];
      if (!item) return;
      item.quantity -= 1;
      if (item.quantity <= 0) {
        delete cart.value[id];
      }
    }

    async function submitOrder() {
      if (!selectedTableId.value) {
        alert('请先选择桌台');
        return;
      }
      if (cartList.value.length === 0) {
        alert('请至少点一个菜品');
        return;
      }
      submitting.value = true;
      try {
        const data = await api('POST', '/api/orders', {
          table_id: selectedTableId.value,
          remark: remark.value,
          items: cartList.value.map((it) => ({
            dish_id: it.dish_id,
            quantity: it.quantity
          }))
        });
        lastOrder.value = data;
        cart.value = {};
        remark.value = '';
        await loadAll();
      } catch (err) {
        alert('下单失败：' + err.message);
      } finally {
        submitting.value = false;
      }
    }

    function formatPrice(p) {
      return Number(p || 0).toFixed(2);
    }

    function fallbackImage(id) {
      return `https://picsum.photos/seed/dish${id}/400/300`;
    }

    onMounted(loadAll);

    return {
      tables,
      categories,
      dishes,
      activeCategoryId,
      selectedTableId,
      cart,
      remark,
      submitting,
      lastOrder,
      filteredDishes,
      cartList,
      totalAmount,
      increment,
      decrement,
      submitOrder,
      formatPrice,
      fallbackImage
    };
  }
}).mount('#app');
