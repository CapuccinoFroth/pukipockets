const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector(".site-nav");

function setMenu(open) {
  nav.classList.toggle("open", open);
  document.body.classList.toggle("menu-open", open);
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
  toggle.setAttribute("aria-label", open ? "Close Menu" : "Open Menu");
}

if (toggle && nav) {
  toggle.addEventListener("click", () => {
    setMenu(!nav.classList.contains("open"));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) setMenu(false);
  });
}

const form = document.querySelector(".contact-form");
const note = document.querySelector(".form-note");

if (form && note) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const name = `${data.get("first") || ""} ${data.get("last") || ""}`.trim();
    const email = String(data.get("email") || "");
    const subject = String(data.get("subject") || "PukiPockets");
    const message = String(data.get("message") || "");
    const body = `${message}\n\n— ${name}\n${email}`;

    window.location.href = `mailto:pukipockets@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    form.classList.add("is-sent");
    note.classList.add("show");
  });
}

const STOCK = {
  "pink-bikini": { M: 1, L: 1 },
  "forest-bikini": { S: 1, M: 2, L: 1, XL: 1 },
  jess: { S: 2, M: 1 },
  "tribal-rashguard": { S: 2, M: 1, L: 1 },
  "forest-rashguard": { S: 1, M: 1 },
  "recycled-rashguard": { S: 2, M: 1, L: 1 },
  "mens-rashguard": { M: 1 },
};

const PAGES = {
  "pink-bikini": "pink-bikini.html",
  "forest-bikini": "forest-bikini.html",
  jess: "jess.html",
  "tribal-rashguard": "tribal-rashguard.html",
  "forest-rashguard": "forest-rashguard.html",
  "recycled-rashguard": "recycled-rashguard.html",
  "mens-rashguard": "mens-rashguard.html",
};

const CART_KEY = "puki-cart";

function readCart() {
  try {
    const data = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function writeCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartCount();
}

function updateCartCount() {
  const count = readCart().reduce((sum, item) => sum + Number(item.qty || 0), 0);
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = count > 0 ? String(count) : "";
  });
}

function remaining(id, size, skip) {
  const cap = STOCK[id]?.[size] || 0;
  const used = readCart().reduce((sum, item, index) => {
    if (skip !== undefined && index === skip) return sum;
    if (item.id === id && item.size === size) return sum + Number(item.qty || 0);
    return sum;
  }, 0);
  return Math.max(0, cap - used);
}

function money(cents) {
  return `$${cents}`;
}

function renderCart() {
  const root = document.querySelector("[data-cart-root]");
  if (!root) return;
  const cart = readCart();
  root.replaceChildren();

  if (!cart.length) {
    const empty = document.createElement("div");
    empty.className = "cart-empty";
    const message = document.createElement("p");
    message.textContent = "Your cart is empty.";
    const link = document.createElement("a");
    link.className = "btn";
    link.href = "shop.html";
    link.textContent = "Continue shopping";
    empty.append(message, link);
    root.append(empty);
    setCartActions(0);
    return;
  }

  const list = document.createElement("ul");
  list.className = "cart-lines";
  let total = 0;

  cart.forEach((item, index) => {
    const qty = Number(item.qty || 0);
    const price = Number(item.price || 0);
    total += price * qty;

    const line = document.createElement("li");
    line.className = "cart-line";

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = "";
    img.width = 96;
    img.height = 120;

    const copy = document.createElement("div");
    const heading = document.createElement("h2");
    const nameLink = document.createElement("a");
    nameLink.href = PAGES[item.id] || "shop.html";
    nameLink.textContent = item.name;
    heading.append(nameLink);
    const detail = document.createElement("p");
    detail.textContent = [item.color, item.size].filter(Boolean).join(" · ");
    const linePrice = document.createElement("p");
    linePrice.textContent = money(price * qty);
    copy.append(heading, detail, linePrice);

    const qtyWrap = document.createElement("div");
    qtyWrap.className = "qty";
    const less = document.createElement("button");
    less.type = "button";
    less.textContent = "–";
    less.setAttribute("aria-label", `Fewer ${item.name}`);
    less.disabled = qty <= 1;
    less.addEventListener("click", () => changeQty(index, qty - 1));
    const count = document.createElement("span");
    count.textContent = String(qty);
    const more = document.createElement("button");
    more.type = "button";
    more.textContent = "+";
    more.setAttribute("aria-label", `More ${item.name}`);
    more.disabled = remaining(item.id, item.size) < 1;
    more.addEventListener("click", () => changeQty(index, qty + 1));
    qtyWrap.append(less, count, more);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "text-link";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      const next = readCart();
      next.splice(index, 1);
      writeCart(next);
      renderCart();
    });

    line.append(img, copy, qtyWrap, remove);
    list.append(line);
  });

  const totalRow = document.createElement("p");
  totalRow.className = "cart-total";
  const totalLabel = document.createElement("span");
  totalLabel.textContent = "Total";
  const totalValue = document.createElement("span");
  totalValue.textContent = money(total);
  totalRow.append(totalLabel, totalValue);
  root.append(list, totalRow);
  setCartActions(total);
}

function setCartActions(total) {
  const actions = document.querySelector("[data-cart-actions]");
  if (actions) actions.hidden = !(total > 0);
  const paypal = document.querySelector("[data-pay='paypal']");
  if (paypal) paypal.href = `https://www.paypal.com/paypalme/lorebacu/${total}USD`;
}

function changeQty(index, qty) {
  const cart = readCart();
  const item = cart[index];
  if (!item) return;
  const nextQty = Math.max(1, Math.min(qty, remaining(item.id, item.size, index)));
  item.qty = nextQty;
  writeCart(cart);
  renderCart();
}

function bindProduct() {
  const product = document.querySelector(".product");
  if (!product) return;

  const hero = product.querySelector(".product-hero");
  const thumbs = [...product.querySelectorAll(".product-thumbs button")];
  const colorButtons = [...product.querySelectorAll("[data-choice='color'] button")];
  const sizeButtons = [...product.querySelectorAll("[data-choice='size'] button")];
  const add = product.querySelector("[data-add-cart]");
  const cartNote = product.querySelector("[data-cart-note]");

  function selected(buttons) {
    return buttons.find((button) => button.getAttribute("aria-pressed") === "true") || null;
  }

  function selectThumb(button) {
    const img = button.querySelector("img");
    if (!hero || !img) return;
    hero.src = img.getAttribute("src");
    hero.alt = img.alt;
    thumbs.forEach((item) => item.setAttribute("aria-pressed", item === button ? "true" : "false"));
  }

  function visibleThumbs() {
    return thumbs.filter((button) => !button.hidden);
  }

  function stepPhoto(direction) {
    const visible = visibleThumbs();
    if (visible.length < 2) return;
    const current = visible.findIndex((button) => button.getAttribute("aria-pressed") === "true");
    const index = current < 0 ? 0 : (current + direction + visible.length) % visible.length;
    selectThumb(visible[index]);
  }

  const stage = product.querySelector(".product-stage");
  if (stage && thumbs.length > 1) {
    const previous = document.createElement("button");
    previous.type = "button";
    previous.className = "photo-arrow prev";
    previous.setAttribute("aria-label", "Previous photo");
    previous.innerHTML = "<span></span>";
    const next = document.createElement("button");
    next.type = "button";
    next.className = "photo-arrow next";
    next.setAttribute("aria-label", "Next photo");
    next.innerHTML = "<span></span>";
    previous.addEventListener("click", () => stepPhoto(-1));
    next.addEventListener("click", () => stepPhoto(1));
    stage.append(previous, next);

    document.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const target = event.target;
      if (target && (target.closest("input, textarea, select") || target.isContentEditable)) return;
      event.preventDefault();
      stepPhoto(event.key === "ArrowRight" ? 1 : -1);
    });
  }

  thumbs.forEach((button) => {
    button.addEventListener("click", () => selectThumb(button));
  });

  colorButtons.forEach((button) => {
    button.addEventListener("click", () => {
      colorButtons.forEach((item) => item.setAttribute("aria-pressed", item === button ? "true" : "false"));
    });
  });

  sizeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      sizeButtons.forEach((item) => item.setAttribute("aria-pressed", item === button ? "true" : "false"));
      if (add) add.disabled = false;
      if (cartNote) cartNote.hidden = true;
    });
  });

  if (add) {
    add.addEventListener("click", () => {
      const sizeButton = selected(sizeButtons);
      if (!sizeButton) return;
      const colorButton = selected(colorButtons);
      const id = product.dataset.id;
      const size = sizeButton.dataset.value;
      const left = remaining(id, size);
      if (cartNote) cartNote.replaceChildren();

      if (left < 1) {
        const cap = STOCK[id]?.[size] || 0;
        if (cartNote) {
          cartNote.hidden = false;
          cartNote.textContent = cap === 1 ? "Only 1 left in this size." : `Only ${cap} left in this size.`;
        }
        return;
      }

      const cart = readCart();
      const color = colorButton ? colorButton.dataset.value : "";
      const image = (colorButton && colorButton.dataset.image) || product.dataset.image;
      const index = cart.findIndex((item) => item.id === id && item.size === size && (item.color || "") === color);
      if (index >= 0) cart[index].qty += 1;
      else {
        cart.push({
          id,
          name: product.dataset.name,
          price: Number(product.dataset.price),
          size,
          color,
          image,
          qty: 1,
        });
      }
      writeCart(cart);
      if (cartNote) {
        cartNote.hidden = false;
        const text = document.createElement("span");
        text.textContent = "Added to cart.";
        const link = document.createElement("a");
        link.className = "text-link";
        link.href = "cart.html";
        link.textContent = "View cart";
        cartNote.append(text, link);
      }
    });
  }
}

updateCartCount();
bindProduct();
renderCart();
