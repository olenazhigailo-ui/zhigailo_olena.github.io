const byId = id => document.getElementById(id);
const landing = byId('landing');
const checkout = byId('checkout');
const cart = byId('cart');
const success = byId('success');
const form = byId('order-form');
const submitOrder = byId('submit-order');
const cartCheckout = byId('cart-checkout');
const storageKey = 'dr-althea-cart-v1';
const sizes = [15, 100];
const prices = { 15: 399, 100: 890 };
const money = amount => `${amount.toLocaleString('uk-UA')} грн`;
let selectedSize = 100;
let cartData = {};
let noticeTimer;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  for (const size of sizes) {
    if (Number.isInteger(saved?.[size]) && saved[size] > 0) {
      cartData[size] = Math.min(saved[size], 99);
    }
  }
} catch {
  // The cart still works in memory if storage is unavailable.
}

function editorial(id, rows) {
  let imageIndex = 0;
  byId(id).innerHTML = rows.map(([word, placement]) => {
    const frame = placement && `<span class="brackets"><span class="bracket-photo"><img src="assets/${id}-${imageIndex++}.webp" alt="" loading="lazy"></span></span>`;
    const label = `<span class="editorial-word">${word}</span>`;
    const left = placement === 'left' ? frame : label;
    const right = placement === 'left' ? label : frame;
    const startRule = '<span class="rule"></span>';
    const middleRule = '<span class="rule middle"></span>';
    const tail = right ? `${middleRule}${right}${startRule}` : middleRule;
    return `<div class="editorial-row">${startRule}${left}${tail}</div>`;
  }).join('');
}

editorial('peace', [['Peace', 'right'], ['for', 'left'], ['your', 'right'], ['skin', 'left']]);
editorial('care', [['For all', 'right'], ['skin', 'left'], ['types', 'right'], ['hydrating'], ['calming']]);
editorial('relief', [['Relief', 'right'], ['cream', 'left'], ['345', 'right'], ['Dr. Althea']]);

byId('ingredients').innerHTML = ingredients.map(([name, text], index) => `
  <article class="ingredient" style="--card-index: ${index}">
    <figure><span class="ingredient-photo"><img src="assets/ingredient-${index}.webp" width="239" height="230" alt="" loading="lazy"></span><figcaption><h2>${name}</h2></figcaption></figure>
    <p>${text}</p>
  </article>`).join('');

byId('composition').innerHTML = '<p><u>Склад:</u></p>' + composition.map((text, index) => {
  if (index === 2) return `<ul><li>${text}</li><li>${composition[3]}</li></ul>`;
  if (index === 3) return '';
  if (index === 1) return `<p><u>${text}</u></p>`;
  if (index === 4) return `<p>${text.replace('Спосіб використання:', '<u>Спосіб використання:</u>')}</p>`;
  return `<p>${text}</p>`;
}).join('');

const compositionPreview = byId('composition-preview');
compositionPreview.textContent = `Склад: ${composition[0].split(', ').slice(0, 4).join(', ')}…`;

const compositionToggle = byId('composition-toggle');
compositionToggle.addEventListener('click', () => {
  const expanded = compositionToggle.getAttribute('aria-expanded') === 'true';
  compositionToggle.setAttribute('aria-expanded', String(!expanded));
  compositionToggle.textContent = expanded ? 'Читати далі' : 'Згорнути склад';
});

const reviews = [
  ['Вероніка', 'У крему легка текстура, не липне. Чудово зволожує та заспокоює шкіру, не забиває пори. Використовую вже третій тюбик поспіль. Найкращий крем з усіх, які я пробувала.'],
  ['Дар’я', 'Крем має легку, комфортну текстуру, швидко поглинається, не залишає жирної плівки й при цьому добре підтримує зволоження. Особливо подобається після активів — шкіра виглядає спокійнішою, м’якою та доглянутою.'],
  ['Лідія', 'Дуже хороший базовий крем для щоденного використання. Обожнюю його легку текстуру і відчуття шовкової шкіри, яку він дає. Можна використовувати як вранці, так і ввечері.'],
];
const reviewTrack = document.querySelector('.review-track');
reviewTrack.innerHTML = reviews.map(([name, text], index) => `
  <article class="review"><div class="review-photo"><img src="assets/review-${index}.webp" alt="" loading="lazy"></div>
    <span class="review-rating" aria-label="5 із 5">★★★★★</span><h2>${name}</h2><p>${text}</p>
  </article>`).join('');
function moveReviews(direction) {
  const cards = [...reviewTrack.children];
  const step = cards[1].offsetLeft - cards[0].offsetLeft;
  const end = Math.max(0, (cards.length - 1) * step + cards[0].offsetWidth - reviewTrack.clientWidth);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (end > 2) {
    const next = Math.round(reviewTrack.scrollLeft / step) * step + direction * step;
    reviewTrack.scrollTo({ left: next > end + 2 ? 0 : next < 0 ? end : next });
    return;
  }

  const positions = cards.map(card => card.getBoundingClientRect().left);
  reviewTrack.style.removeProperty('--review-drag');
  const wrapped = direction > 0 ? cards[0] : cards.at(-1);
  if (direction > 0) reviewTrack.append(wrapped);
  else reviewTrack.prepend(wrapped);
  cards.forEach((card, index) => {
    card.getAnimations().forEach(animation => animation.cancel());
    if (reduced) return;
    const distance = card === wrapped ? 35 * direction : positions[index] - card.getBoundingClientRect().left;
    card.animate([
      { transform: `translateX(${distance}px)`, opacity: card === wrapped ? 0 : 1 },
      { transform: 'translateX(0)', opacity: 1 },
    ], { duration: 740, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  });
}

document.querySelector('.review-prev').addEventListener('click', () => moveReviews(-1));
document.querySelector('.review-next').addEventListener('click', () => moveReviews(1));
reviewTrack.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  moveReviews(event.key === 'ArrowLeft' ? -1 : 1);
});

let reviewDrag;
reviewTrack.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  reviewDrag = { id: event.pointerId, x: event.clientX, time: event.timeStamp, left: reviewTrack.scrollLeft, scrollable: reviewTrack.children[0].offsetWidth >= reviewTrack.clientWidth - 2, active: false };
});
reviewTrack.addEventListener('pointermove', event => {
  if (reviewDrag?.id !== event.pointerId) return;
  const delta = event.clientX - reviewDrag.x;
  if (!reviewDrag.active && Math.abs(delta) < 6) return;
  if (!reviewDrag.active) {
    reviewDrag.active = true;
    reviewTrack.setPointerCapture(event.pointerId);
    reviewTrack.classList.add('is-dragging');
  }
  if (reviewDrag.scrollable) {
    reviewTrack.scrollLeft = reviewDrag.left - delta;
  } else {
    reviewTrack.style.setProperty('--review-drag', `${Math.max(-30, Math.min(30, delta * .25))}px`);
  }
});
function finishReviewDrag(event) {
  if (reviewDrag?.id !== event.pointerId) return;
  const drag = reviewDrag;
  reviewDrag = undefined;
  if (!drag.active) return;
  reviewTrack.classList.remove('is-dragging');

  const distance = event.clientX - drag.x;
  const speed = distance / Math.max(1, event.timeStamp - drag.time);
  const projected = distance + speed * 100;
  if (event.type === 'pointerup' && Math.abs(projected) >= 36) {
    if (drag.scrollable) {
      const step = reviewTrack.children[1].offsetLeft - reviewTrack.children[0].offsetLeft;
      const position = drag.left - projected;
      reviewTrack.scrollTo({ left: Math.round(position / step) * step });
    } else {
      moveReviews(projected < 0 ? 1 : -1);
    }
  }
  reviewTrack.style.removeProperty('--review-drag');
}
reviewTrack.addEventListener('pointerup', finishReviewDrag);
reviewTrack.addEventListener('pointercancel', finishReviewDrag);
reviewTrack.addEventListener('lostpointercapture', finishReviewDrag);
reviewTrack.addEventListener('pointerleave', event => {
  if (!reviewDrag?.active) finishReviewDrag(event);
});

function itemMarkup(size, count) {
  return `<article class="cart-item">
     <img src="assets/tube.webp" alt="">
     <div><h3>Relief Cream 345<br>Dr.Althea</h3><p>${size} мл</p>
       <div class="item-controls"><strong>${money(prices[size] * count)}</strong><div class="quantity">
         <button type="button" data-size="${size}" data-change="minus" aria-label="Зменшити кількість, ${size} мл">−</button>
         <output aria-label="Кількість">${count}</output>
         <button type="button" data-size="${size}" data-change="plus" aria-label="Збільшити кількість, ${size} мл" ${count === 99 ? 'disabled' : ''}>+</button>
       </div></div>
       <button type="button" class="remove" data-size="${size}" data-change="remove" aria-label="Видалити товар, ${size} мл">
         <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
           <path d="M4 5h16M9 3h6M6 8h12v13H6z"/>
         </svg>
       </button>
     </div>
   </article>`;
}

function updateForm() {
  const hasCity = form.elements.city.value.trim().length > 0;
  const { delivery, branch } = form.elements;
  byId('delivery-option').hidden = !hasCity;
  const location = byId('delivery-location');
  location.hidden = !hasCity;
  branch.disabled = !hasCity;
  location.firstElementChild.textContent = delivery.value === 'Укрпошта'
    ? 'Індекс відділення'
    : 'Номер відділення або поштомата';
  byId('payment-options').hidden = !hasCity;
  const hasNames = form.elements.firstName.value.trim() && form.elements.lastName.value.trim();
  const phoneDigits = form.elements.phone.value.replace(/\D/g, '').length;
  submitOrder.disabled = !Object.keys(cartData).length || !hasCity || !branch.value.trim() || !hasNames || phoneDigits < 7 || !form.checkValidity();
}

function renderCart() {
  const entries = Object.entries(cartData);
  const count = entries.reduce((sum, [, qty]) => sum + qty, 0);
  const items = entries.map(([size, qty]) => itemMarkup(size, qty)).join('') || '<p>Корзина порожня.</p>';
  for (const id of ['cart-items', 'checkout-items']) {
    const container = byId(id);
    const active = container.contains(document.activeElement) ? document.activeElement.dataset : null;
    container.innerHTML = items;
    if (active) {
      const replacement = container.querySelector(`[data-size="${active.size}"][data-change="${active.change}"]:not(:disabled)`);
      (replacement || container.querySelector('button:not(:disabled)') || (id === 'cart-items' ? byId('cart-close') : byId('checkout-back'))).focus();
    }
  }
  byId('cart-count').textContent = count;
  byId('photo-cart-count').textContent = count;
  cartCheckout.hidden = !count;
  const total = entries.reduce((sum, [size, quantity]) => sum + prices[size] * quantity, 0);
  document.querySelectorAll('[data-total]').forEach(node => { node.textContent = money(total); });
  updateForm();
}

function setQuantity(size, quantity) {
  if (quantity > 0) cartData[size] = Math.min(quantity, 99);
  else delete cartData[size];
  try { localStorage.setItem(storageKey, JSON.stringify(cartData)); } catch {}
  renderCart();
}

function announce(text) {
  const notice = byId('notice');
  notice.textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 2500);
}

function bump(node) {
  node.classList.remove('bump');
  void node.offsetWidth;
  node.classList.add('bump');
}

document.querySelector('.sizes').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || Number(button.dataset.size) === selectedSize) return;
  selectedSize = Number(button.dataset.size);
  byId('product-price').textContent = money(prices[selectedSize]);
  bump(byId('product-price'));
  for (const sizeButton of document.querySelectorAll('.sizes button')) {
    sizeButton.setAttribute('aria-pressed', sizeButton === button);
  }
});
byId('add').addEventListener('click', () => {
  const quantity = cartData[selectedSize] || 0;
  if (quantity >= 99) {
    announce('Досягнуто ліміт для цього об’єму.');
    return;
  }
  setQuantity(selectedSize, quantity + 1);
  bump(byId('add'));
  bump(byId('cart-count'));
  announce(`Додано до кошика · ${selectedSize} мл`);
});
for (const id of ['cart-items', 'checkout-items']) {
  byId(id).addEventListener('click', event => {
    const button = event.target.closest('[data-change]');
    if (!button) return;
    const size = Number(button.dataset.size);
    const quantity = cartData[size] || 0;
    switch (button.dataset.change) {
      case 'plus': setQuantity(size, quantity + 1); break;
      case 'minus': setQuantity(size, quantity - 1); break;
      case 'remove': setQuantity(size, 0); break;
    }
  });
}
byId('cart-open').addEventListener('click', () => cart.showModal());
byId('photo-cart-open').addEventListener('click', () => cart.showModal());

{
  const photoHeader = byId('photo-header');
  const compact = matchMedia('(max-width: 767px), (max-width: 950px) and (max-height: 500px) and (pointer: coarse)');
  const hero = byId('top');
  const footer = landing.querySelector('footer');
  const activePhotos = new Set();
  let headerFrame = 0;

  function updateHeader() {
    if (headerFrame) return;
    headerFrame = requestAnimationFrame(() => {
      headerFrame = 0;
      const visible = !landing.hidden && (compact.matches
        ? hero.getBoundingClientRect().bottom <= 0 &&
          footer.getBoundingClientRect().top > photoHeader.offsetHeight
        : activePhotos.size > 0);
      photoHeader.inert = !visible;
      photoHeader.classList.toggle('photo-header-visible', visible);
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= .18) activePhotos.add(entry.target);
        else activePhotos.delete(entry.target);
      }
      updateHeader();
    }, { threshold: .18 });
    document.querySelectorAll('.captioned-banner').forEach(photo => observer.observe(photo));
  }
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader);
  window.addEventListener('hashchange', updateHeader);
  document.addEventListener('landing-ready', updateHeader);
  updateHeader();
}
byId('cart-close').addEventListener('click', () => cart.close());
cart.addEventListener('click', event => {
  if (event.target !== cart) return;
  const bounds = cart.getBoundingClientRect();
  if (event.clientX < bounds.left) cart.close();
});
cartCheckout.addEventListener('click', () => cart.close());
function renderRoute() {
  let hash = location.hash;
  if (hash === '#checkout' && !Object.keys(cartData).length) {
    history.replaceState(null, '', '#product');
    hash = '#product';
  }
  const showingCheckout = hash === '#checkout';
  const changed = checkout.hidden === showingCheckout;
  landing.hidden = showingCheckout;
  checkout.hidden = !showingCheckout;
  if (showingCheckout && changed) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    byId('checkout-back').focus({ preventScroll: true });
  } else if (!showingCheckout && changed && hash) {
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }
}
window.addEventListener('hashchange', renderRoute);
form.addEventListener('input', updateForm);
form.elements.delivery.addEventListener('change', () => {
  form.elements.branch.value = '';
  updateForm();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  updateForm();
  if (submitOrder.disabled) return;
  const { city, branch, delivery, payment } = form.elements;
  const total = byId('checkout').querySelector('[data-total]').textContent;
  byId('success-details').textContent = [
    delivery.value, city.value.trim(), branch.value.trim(), payment.value, total,
  ].join(' · ');
  form.reset();
  success.showModal();
  for (const size of Object.keys(cartData)) delete cartData[size];
  setQuantity(100, 0);
});
byId('success-close').addEventListener('click', () => success.close());
success.addEventListener('close', () => {
  history.replaceState(null, '', '#top');
  renderRoute();
  byId('cart-open').focus({ preventScroll: true });
});
renderCart();
renderRoute();

 
// Fit the visible glyphs to the edges of each wordmark container.
if (document.fonts) for (const wordmark of document.querySelectorAll('.wordmark')) {
  const titleLines = wordmark.querySelectorAll('.wordmark-line');
  const measure = document.createElement('canvas').getContext('2d');
  const baseline = wordmark.querySelector('.title-baseline');
  const boundary = wordmark.parentElement;

  function fitWordmark() {
    if (!wordmark.clientWidth || !measure) return;
    const style = getComputedStyle(wordmark);
    const bounds = boundary.getBoundingClientRect();
    const edgeInset = 1.5;
    measure.font = `${style.fontWeight} ${style.fontSize} "JetBrains Mono"`;
    for (const [index, line] of titleLines.entries()) {
      const text = line.firstElementChild.textContent.toUpperCase();
      const metrics = measure.measureText(text);
      const inkWidth = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
      const scale = index === 0 ? 1 : (bounds.width - 2 * edgeInset) / inkWidth;
      line.style.setProperty('--title-scale', scale);
      line.style.setProperty('--title-left', `${metrics.actualBoundingBoxLeft * scale + edgeInset}px`);
      if (index === titleLines.length - 1) {
        // offsetTop measures the marker before the intro applies its transforms.
        let baselineTop = 0;
        for (let marker = baseline; marker && marker !== wordmark; marker = marker.offsetParent) {
          baselineTop += marker.offsetTop;
        }
        let inkBottom = baselineTop + metrics.actualBoundingBoxDescent;
        let bottom = wordmark.clientHeight - inkBottom - edgeInset;
        if (boundary.classList.contains('hero')) {
          const glyphDescent = Math.min(...Array.from(text.replaceAll(' ', ''), glyph =>
            measure.measureText(glyph).actualBoundingBoxDescent
          ));
          // Align the shortest glyph to the edge and let the hero clip lower glyphs.
          const baselineY = baseline.getBoundingClientRect().top - wordmark.getBoundingClientRect().top;
          inkBottom = baselineY + glyphDescent;
          bottom = wordmark.getBoundingClientRect().height - inkBottom + 1;
        }
        wordmark.style.setProperty('--title-bottom', `${bottom}px`);
      }
    }
  }

  document.fonts.ready.then(fitWordmark);
  new ResizeObserver(fitWordmark).observe(wordmark);
}
