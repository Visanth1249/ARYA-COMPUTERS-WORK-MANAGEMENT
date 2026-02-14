const STORAGE_KEYS = {
  repairs: 'shop_repairs',
  inventory: 'shop_inventory'
};

const defaultInventory = [
  { name: 'SSD 256GB', qty: 6 },
  { name: 'RAM 8GB', qty: 10 },
  { name: 'Laptop Charger', qty: 4 }
];

let repairs = load(STORAGE_KEYS.repairs, []);
let inventory = load(STORAGE_KEYS.inventory, defaultInventory);

const repairForm = document.querySelector('#repair-form');
const inventoryForm = document.querySelector('#inventory-form');
const columns = {
  todo: document.querySelector('#todo'),
  doing: document.querySelector('#doing'),
  done: document.querySelector('#done')
};
const inventoryList = document.querySelector('#inventory-list');
const template = document.querySelector('#repair-template');

repairForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const record = {
    id: crypto.randomUUID(),
    device: document.querySelector('#device').value.trim(),
    issue: document.querySelector('#issue').value.trim(),
    assignedTo: document.querySelector('#assignedTo').value.trim(),
    status: document.querySelector('#status').value,
    partsUsed: parseParts(document.querySelector('#partsUsed').value)
  };

  if (!record.device || !record.issue || !record.assignedTo) {
    return;
  }

  const inventoryIssue = consumeParts(record.partsUsed);
  if (inventoryIssue) {
    alert(inventoryIssue);
    return;
  }

  repairs.push(record);
  persist();
  repairForm.reset();
  render();
});

inventoryForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = document.querySelector('#part-name').value.trim();
  const qty = Number(document.querySelector('#part-qty').value);

  if (!name || Number.isNaN(qty) || qty < 0) {
    return;
  }

  const existing = inventory.find(
    (item) => item.name.toLowerCase() === name.toLowerCase()
  );

  if (existing) {
    existing.qty = qty;
  } else {
    inventory.push({ name, qty });
  }

  persist();
  inventoryForm.reset();
  renderInventory();
});

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEYS.repairs, JSON.stringify(repairs));
  localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
}

function parseParts(input) {
  if (!input.trim()) {
    return [];
  }

  return input
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [name, qtyText] = entry.split(':').map((piece) => piece.trim());
      const qty = Number(qtyText || 1);
      return {
        name,
        qty: Number.isNaN(qty) || qty <= 0 ? 1 : qty
      };
    })
    .filter((item) => item.name);
}

function consumeParts(partsList) {
  for (const part of partsList) {
    const match = inventory.find(
      (item) => item.name.toLowerCase() === part.name.toLowerCase()
    );

    if (!match) {
      return `Part \"${part.name}\" is not in inventory.`;
    }

    if (match.qty < part.qty) {
      return `Not enough stock for ${part.name}. Available: ${match.qty}`;
    }
  }

  for (const part of partsList) {
    const match = inventory.find(
      (item) => item.name.toLowerCase() === part.name.toLowerCase()
    );
    match.qty -= part.qty;
  }

  return null;
}

function render() {
  Object.values(columns).forEach((column) => {
    column.innerHTML = '';
  });

  repairs.forEach((repair) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.querySelector('.device').textContent = repair.device;
    card.querySelector('.issue').textContent = repair.issue;
    card.querySelector('.assigned').textContent = repair.assignedTo;
    card.querySelector('.parts').textContent = repair.partsUsed.length
      ? repair.partsUsed.map((part) => `${part.name} x${part.qty}`).join(', ')
      : 'No parts used';

    const moveSelect = card.querySelector('.move-status');
    moveSelect.value = repair.status;
    moveSelect.addEventListener('change', (event) => {
      repair.status = event.target.value;
      persist();
      render();
    });

    card.querySelector('.delete-btn').addEventListener('click', () => {
      repairs = repairs.filter((item) => item.id !== repair.id);
      persist();
      render();
    });

    columns[repair.status].append(card);
  });

  Object.entries(columns).forEach(([status, column]) => {
    if (!column.children.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent =
        status === 'todo'
          ? 'No pending repairs.'
          : status === 'doing'
            ? 'No active repairs.'
            : 'No completed repairs.';
      column.append(empty);
    }
  });

  renderInventory();
}

function renderInventory() {
  inventoryList.innerHTML = '';

  if (!inventory.length) {
    inventoryList.innerHTML = '<p class="empty-state">No inventory items yet.</p>';
    return;
  }

  inventory
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach((item) => {
      const row = document.createElement('div');
      row.className = 'inventory-item';
      const lowStock = item.qty <= 2 ? 'low-stock' : '';
      row.innerHTML = `<span>${item.name}</span><span class="${lowStock}">${item.qty}</span>`;
      inventoryList.append(row);
    });
}

render();
