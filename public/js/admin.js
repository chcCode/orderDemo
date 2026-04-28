const { createApp, ref, onMounted, reactive } = Vue;

async function api(method, url, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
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
    const tab = ref('orders');

    const orders = ref([]);
    const orderFilter = reactive({ status: '', date: '' });
    const orderDetail = ref(null);

    const categories = ref([]);
    const categoryForm = reactive({ id: 0, name: '', sort: 0 });

    const tables = ref([]);
    const tableForm = reactive({ id: 0, name: '', seats: 4 });

    const dishes = ref([]);
    const dishQuery = reactive({ category_id: 0, keyword: '' });
    const dishForm = reactive({
      id: 0,
      category_id: 0,
      name: '',
      price: 0,
      image: '',
      description: '',
      status: 1
    });

    function formatPrice(p) {
      return Number(p || 0).toFixed(2);
    }

    function orderStatusText(s) {
      return ({ 0: '待支付', 1: '已支付', 2: '已取消' })[s] || '未知';
    }
    function orderStatusTag(s) {
      return ({ 0: 'tag-orange', 1: 'tag-green', 2: 'tag-red' })[s] || 'tag-gray';
    }

    async function loadOrders() {
      const params = new URLSearchParams();
      if (orderFilter.status !== '') params.append('status', orderFilter.status);
      if (orderFilter.date) params.append('date', orderFilter.date);
      orders.value = await api('GET', '/api/orders?' + params.toString());
    }

    async function viewOrder(id) {
      orderDetail.value = await api('GET', '/api/orders/' + id);
    }

    async function payOrder(id) {
      if (!confirm('确认该订单已支付？')) return;
      try {
        await api('POST', `/api/orders/${id}/pay`);
        await loadOrders();
      } catch (e) { alert(e.message); }
    }

    async function cancelOrder(id) {
      if (!confirm('确认取消该订单？')) return;
      try {
        await api('POST', `/api/orders/${id}/cancel`);
        await loadOrders();
      } catch (e) { alert(e.message); }
    }

    async function loadCategories() {
      categories.value = await api('GET', '/api/categories');
    }

    function editCategory(c) {
      Object.assign(categoryForm, { id: c.id, name: c.name, sort: c.sort });
    }

    function resetCategoryForm() {
      Object.assign(categoryForm, { id: 0, name: '', sort: 0 });
    }

    async function saveCategory() {
      if (!categoryForm.name) { alert('请输入分类名称'); return; }
      try {
        if (categoryForm.id) {
          await api('PUT', '/api/categories/' + categoryForm.id, {
            name: categoryForm.name, sort: categoryForm.sort
          });
        } else {
          await api('POST', '/api/categories', {
            name: categoryForm.name, sort: categoryForm.sort
          });
        }
        resetCategoryForm();
        await loadCategories();
      } catch (e) { alert(e.message); }
    }

    async function deleteCategory(c) {
      if (!confirm(`确认删除分类「${c.name}」？`)) return;
      try {
        await api('DELETE', '/api/categories/' + c.id);
        await loadCategories();
      } catch (e) { alert(e.message); }
    }

    async function loadTables() {
      tables.value = await api('GET', '/api/tables');
    }

    function editTable(t) {
      Object.assign(tableForm, { id: t.id, name: t.name, seats: t.seats });
    }

    function resetTableForm() {
      Object.assign(tableForm, { id: 0, name: '', seats: 4 });
    }

    async function saveTable() {
      if (!tableForm.name) { alert('请输入桌台名称'); return; }
      try {
        if (tableForm.id) {
          await api('PUT', '/api/tables/' + tableForm.id, {
            name: tableForm.name, seats: tableForm.seats
          });
        } else {
          await api('POST', '/api/tables', {
            name: tableForm.name, seats: tableForm.seats
          });
        }
        resetTableForm();
        await loadTables();
      } catch (e) { alert(e.message); }
    }

    async function deleteTable(t) {
      if (!confirm(`确认删除桌台「${t.name}」？`)) return;
      try {
        await api('DELETE', '/api/tables/' + t.id);
        await loadTables();
      } catch (e) { alert(e.message); }
    }

    async function loadDishes() {
      const params = new URLSearchParams();
      if (dishQuery.category_id) params.append('category_id', dishQuery.category_id);
      if (dishQuery.keyword) params.append('keyword', dishQuery.keyword);
      dishes.value = await api('GET', '/api/dishes?' + params.toString());
    }

    function editDish(d) {
      Object.assign(dishForm, {
        id: d.id,
        category_id: d.category_id,
        name: d.name,
        price: Number(d.price),
        image: d.image,
        description: d.description,
        status: d.status
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function resetDishForm() {
      Object.assign(dishForm, {
        id: 0, category_id: 0, name: '', price: 0,
        image: '', description: '', status: 1
      });
    }

    async function saveDish() {
      if (!dishForm.category_id) { alert('请选择分类'); return; }
      if (!dishForm.name) { alert('请输入菜品名称'); return; }
      if (dishForm.price < 0) { alert('价格不能为负'); return; }
      try {
        const payload = {
          category_id: dishForm.category_id,
          name: dishForm.name,
          price: dishForm.price,
          image: dishForm.image,
          description: dishForm.description,
          status: dishForm.status
        };
        if (dishForm.id) {
          await api('PUT', '/api/dishes/' + dishForm.id, payload);
        } else {
          await api('POST', '/api/dishes', payload);
        }
        resetDishForm();
        await loadDishes();
      } catch (e) { alert(e.message); }
    }

    async function toggleDish(d) {
      try {
        await api('PATCH', `/api/dishes/${d.id}/status`, { status: d.status === 1 ? 0 : 1 });
        await loadDishes();
      } catch (e) { alert(e.message); }
    }

    async function deleteDish(d) {
      if (!confirm(`确认删除菜品「${d.name}」？`)) return;
      try {
        await api('DELETE', '/api/dishes/' + d.id);
        await loadDishes();
      } catch (e) { alert(e.message); }
    }

    async function switchTab(t) {
      tab.value = t;
      if (t === 'orders') await loadOrders();
      else if (t === 'dishes') { await loadCategories(); await loadDishes(); }
      else if (t === 'categories') await loadCategories();
      else if (t === 'tables') await loadTables();
    }

    onMounted(async () => {
      await loadCategories();
      await loadOrders();
    });

    return {
      tab, switchTab,
      orders, orderFilter, orderDetail,
      loadOrders, viewOrder, payOrder, cancelOrder,
      categories, categoryForm, editCategory, resetCategoryForm, saveCategory, deleteCategory,
      tables, tableForm, editTable, resetTableForm, saveTable, deleteTable,
      dishes, dishQuery, dishForm, loadDishes,
      editDish, resetDishForm, saveDish, toggleDish, deleteDish,
      formatPrice, orderStatusText, orderStatusTag
    };
  }
}).mount('#app');
