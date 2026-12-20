import type { QuartzComponent, QuartzComponentConstructor } from "../../components/types"

// 全局图片灯箱组件（滚轮缩放 + 拖拽平移 + 双击复位 + Esc 关闭）。
// 不渲染任何布局内容，灯箱 DOM 在 afterDOMLoaded 里动态创建。
//
// 关键点：Quartz 使用 SPA 客户端路由，切页时 micromorph 会替换 document.body 的全部子节点，
// 导致直接挂在 body 上的灯箱 overlay 被销毁。本组件在 nav / render 事件中重建 overlay，
// 因此无论在首页硬刷新还是客户端切页后，点击图片都能正常放大。
const ImageZoom: QuartzComponentConstructor = () => {
  const component: QuartzComponent = () => {
    return null
  }

  component.css = `
.img-zoom-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.88);
  display: none;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  cursor: zoom-out;
  overflow: hidden;
  user-select: none;
}
.img-zoom-overlay.open { display: flex; }
.img-zoom-img {
  max-width: 90vw;
  max-height: 90vh;
  transform-origin: center center;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
  touch-action: none;
  will-change: transform;
}
.img-zoom-img.grabbing { cursor: grabbing; }
.img-zoom-hint {
  position: fixed;
  bottom: 18px;
  left: 50%;
  transform: translateX(-50%);
  color: #ddd;
  font-size: 13px;
  background: rgba(0, 0, 0, 0.45);
  padding: 6px 14px;
  border-radius: 20px;
  pointer-events: none;
}
`

  component.afterDOMLoaded = `
(function () {
  if (window.__imgZoomReady) return;
  window.__imgZoomReady = true;

  var overlay, zoomImg, hint;
  var scale = 1, posX = 0, posY = 0, panning = false, startX = 0, startY = 0;

  function apply() {
    if (!zoomImg) return;
    zoomImg.style.transform = 'translate(' + posX + 'px,' + posY + 'px) scale(' + scale + ')';
  }
  function reset() { scale = 1; posX = 0; posY = 0; apply(); }
  function startPan(clientX, clientY) {
    panning = true;
    startX = clientX - posX;
    startY = clientY - posY;
    if (zoomImg) zoomImg.classList.add('grabbing');
  }
  function movePan(clientX, clientY) {
    if (!panning) return;
    posX = clientX - startX;
    posY = clientY - startY;
    apply();
  }
  function stopPan() {
    if (!panning) return;
    panning = false;
    if (zoomImg) zoomImg.classList.remove('grabbing');
  }
  function openImg(src, alt) {
    zoomImg.src = src;
    zoomImg.alt = alt;
    reset();
    overlay.classList.add('open');
  }
  function closeImg() {
    stopPan();
    overlay.classList.remove('open');
  }

  function ensureOverlay() {
    overlay = document.querySelector('.img-zoom-overlay');
    if (overlay) { zoomImg = overlay.querySelector('.img-zoom-img'); return; }

    overlay = document.createElement('div');
    overlay.className = 'img-zoom-overlay';
    zoomImg = document.createElement('img');
    zoomImg.className = 'img-zoom-img';
    zoomImg.draggable = false;
    zoomImg.setAttribute('draggable', 'false');
    hint = document.createElement('div');
    hint.className = 'img-zoom-hint';
    hint.textContent = 'Scroll=Zoom - Drag=Pan - Click=Reset - Esc=Close'; // 滚轮缩放 · 拖拽平移 · 双击复位 · Esc 关闭
    overlay.appendChild(zoomImg);
    overlay.appendChild(hint);
    document.body.appendChild(overlay);

    overlay.addEventListener('wheel', function (e) {
      e.preventDefault();
      var factor = e.deltaY < 0 ? 1.12 : 0.89;
      scale = Math.min(Math.max(scale * factor, 0.2), 8);
      apply();
    }, { passive: false });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeImg();
    });

    zoomImg.addEventListener('dragstart', function (e) {
      e.preventDefault();
      return false;
    });

    zoomImg.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      startPan(e.clientX, e.clientY);
    });

    zoomImg.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      e.preventDefault();
      startPan(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });

    zoomImg.addEventListener('dblclick', reset);
  }

  function ensureDocListeners() {
    if (window.__imgZoomDocReady) return;
    window.__imgZoomDocReady = true;

    window.addEventListener('mousemove', function (e) {
      if (!panning) return;
      if ((e.buttons & 1) === 0) {
        stopPan();
        return;
      }
      e.preventDefault();
      movePan(e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', stopPan);
    window.addEventListener('blur', stopPan);

    window.addEventListener('touchmove', function (e) {
      if (!panning || e.touches.length !== 1) return;
      e.preventDefault();
      movePan(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });

    window.addEventListener('touchend', stopPan);
    window.addEventListener('touchcancel', stopPan);

    document.addEventListener('click', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      if (img === zoomImg) return;
      if (img.closest('header')) return;
      if (img.closest('.explorer')) return;
      if (img.closest('[data-component="explorer"]')) return;
      if (/icon|logo/i.test(img.className || '')) return;
      e.preventDefault();
      openImg(img.currentSrc || img.src, img.alt);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeImg();
    });
  }

  function init() { ensureOverlay(); ensureDocListeners(); }

  init();
  document.addEventListener('nav', init);
  document.addEventListener('render', init);
})();
`

  return component
}

export { ImageZoom }
