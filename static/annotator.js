/**
 * Annotator tích hợp trong modal Sửa MIS
 * Vẽ khung đỏ trực tiếp trên ảnh trong form chỉnh sửa
 */
(function() {
    // State per image type
    const state = { ok: { rects: [], selected: null, drawing: false }, ng: { rects: [], selected: null, drawing: false } };
    let activeType = null;
    let startX = 0, startY = 0;
    let isDragging = false, isResizing = false, resizeHandle = null;
    let dragOffsetX = 0, dragOffsetY = 0;

    // Initialize annotation areas when modal opens with existing data
    window.initAnnotations = function(type, imgSrc, annotationsStr) {
        const area = document.getElementById('anno-area-' + type);
        const annoImg = document.getElementById('anno-img-' + type);
        
        if (!imgSrc) {
            area.style.display = 'none';
            return;
        }

        area.style.display = 'block';
        annoImg.src = imgSrc;
        state[type].rects = annotationsStr ? JSON.parse(annotationsStr) : [];
        state[type].selected = null;
        state[type].drawing = false;

        annoImg.onload = function() { renderAnno(type); };
        if (annoImg.complete) setTimeout(() => renderAnno(type), 30);
    };

    window.resetAnnotations = function() {
        state.ok = { rects: [], selected: null, drawing: false };
        state.ng = { rects: [], selected: null, drawing: false };
        document.getElementById('anno-area-ok').style.display = 'none';
        document.getElementById('anno-area-ng').style.display = 'none';
    };

    window.getAnnotationsJSON = function(type) {
        return JSON.stringify(state[type].rects);
    };

    window.startDrawRect = function(type) {
        state[type].drawing = true;
        state[type].selected = null;
        const overlay = document.getElementById('anno-overlay-' + type);
        overlay.style.cursor = 'crosshair';
        renderAnno(type);
    };

    function renderAnno(type) {
        const overlay = document.getElementById('anno-overlay-' + type);
        const annoImg = document.getElementById('anno-img-' + type);
        const imgW = annoImg.clientWidth;
        const imgH = annoImg.clientHeight;

        overlay.style.width = imgW + 'px';
        overlay.style.height = imgH + 'px';
        overlay.innerHTML = '';

        state[type].rects.forEach((r, i) => {
            const isSelected = state[type].selected === i;
            const div = document.createElement('div');
            div.style.cssText = `
                position:absolute;
                left:${r.x}%; top:${r.y}%; width:${r.w}%; height:${r.h}%;
                border:${isSelected ? '2.5px' : '2px'} solid #ff0000;
                box-sizing:border-box; cursor:move;
                ${isSelected ? 'box-shadow:0 0 0 1px white;' : ''}
            `;
            div.dataset.idx = i;
            div.dataset.type = type;
            div.className = 'anno-rect';

            if (isSelected) {
                ['tl','tr','bl','br'].forEach(pos => {
                    const h = document.createElement('div');
                    const cur = pos === 'tl' ? 'nw-resize' : pos === 'tr' ? 'ne-resize' : pos === 'bl' ? 'sw-resize' : 'se-resize';
                    h.style.cssText = `
                        position:absolute; width:8px; height:8px;
                        background:#ff0000; border:1px solid white; border-radius:50%;
                        cursor:${cur};
                        ${pos.includes('t') ? 'top:-4px;' : 'bottom:-4px;'}
                        ${pos.includes('l') ? 'left:-4px;' : 'right:-4px;'}
                    `;
                    h.dataset.handle = pos;
                    h.className = 'anno-handle';
                    div.appendChild(h);
                });

                // Delete button
                const del = document.createElement('div');
                del.style.cssText = `
                    position:absolute; top:-12px; right:-12px;
                    width:18px; height:18px; background:#dc2626; color:white;
                    border-radius:50%; font-size:11px; line-height:18px; text-align:center;
                    cursor:pointer; font-weight:bold;
                `;
                del.textContent = '×';
                del.className = 'anno-del';
                div.appendChild(del);
            }

            overlay.appendChild(div);
        });
    }

    function getOverlayPos(e, type) {
        const overlay = document.getElementById('anno-overlay-' + type);
        const rect = overlay.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    // Event delegation on document for all annotation overlays
    document.addEventListener('mousedown', function(e) {
        const target = e.target;

        // Delete button
        if (target.classList.contains('anno-del')) {
            e.preventDefault();
            const rectDiv = target.parentElement;
            const type = rectDiv.dataset.type;
            const idx = parseInt(rectDiv.dataset.idx);
            state[type].rects.splice(idx, 1);
            state[type].selected = null;
            renderAnno(type);
            return;
        }

        // Resize handle
        if (target.classList.contains('anno-handle')) {
            e.preventDefault();
            const rectDiv = target.parentElement;
            activeType = rectDiv.dataset.type;
            isResizing = true;
            resizeHandle = target.dataset.handle;
            const pos = getOverlayPos(e, activeType);
            startX = pos.x;
            startY = pos.y;
            return;
        }

        // Click on rect to select/drag
        if (target.classList.contains('anno-rect')) {
            e.preventDefault();
            activeType = target.dataset.type;
            const idx = parseInt(target.dataset.idx);
            const s = state[activeType];

            if (!s.drawing) {
                s.selected = idx;
                isDragging = true;
                const annoImg = document.getElementById('anno-img-' + activeType);
                const imgW = annoImg.clientWidth;
                const imgH = annoImg.clientHeight;
                const r = s.rects[idx];
                const pos = getOverlayPos(e, activeType);
                dragOffsetX = pos.x - (r.x * imgW / 100);
                dragOffsetY = pos.y - (r.y * imgH / 100);
                renderAnno(activeType);
            }
            return;
        }

        // Click on overlay (empty space or drawing)
        const overlay = target.closest('[id^="anno-overlay-"]');
        if (overlay) {
            e.preventDefault();
            activeType = overlay.id.replace('anno-overlay-', '');
            const s = state[activeType];

            if (s.drawing) {
                const pos = getOverlayPos(e, activeType);
                startX = pos.x;
                startY = pos.y;
                // Create preview
                const preview = document.createElement('div');
                preview.id = 'draw-preview-' + activeType;
                preview.style.cssText = 'position:absolute;border:2px solid #ff0000;background:rgba(255,0,0,0.08);box-sizing:border-box;pointer-events:none;';
                overlay.appendChild(preview);
            } else {
                s.selected = null;
                renderAnno(activeType);
            }
            return;
        }
    });

    document.addEventListener('mousemove', function(e) {
        if (!activeType) return;
        const s = state[activeType];
        const annoImg = document.getElementById('anno-img-' + activeType);
        const imgW = annoImg.clientWidth;
        const imgH = annoImg.clientHeight;
        const pos = getOverlayPos(e, activeType);

        if (s.drawing) {
            const preview = document.getElementById('draw-preview-' + activeType);
            if (preview) {
                const x = Math.min(startX, pos.x);
                const y = Math.min(startY, pos.y);
                const w = Math.abs(pos.x - startX);
                const h = Math.abs(pos.y - startY);
                preview.style.left = x + 'px';
                preview.style.top = y + 'px';
                preview.style.width = w + 'px';
                preview.style.height = h + 'px';
            }
            return;
        }

        if (isDragging && s.selected !== null) {
            const r = s.rects[s.selected];
            let newX = (pos.x - dragOffsetX) / imgW * 100;
            let newY = (pos.y - dragOffsetY) / imgH * 100;
            newX = Math.max(0, Math.min(100 - r.w, newX));
            newY = Math.max(0, Math.min(100 - r.h, newY));
            r.x = newX;
            r.y = newY;
            renderAnno(activeType);
            return;
        }

        if (isResizing && s.selected !== null) {
            const r = s.rects[s.selected];
            const dx = (pos.x - startX) / imgW * 100;
            const dy = (pos.y - startY) / imgH * 100;

            if (resizeHandle === 'br') { r.w = Math.max(3, r.w + dx); r.h = Math.max(3, r.h + dy); }
            else if (resizeHandle === 'tl') { if (r.w - dx > 3) { r.x += dx; r.w -= dx; } if (r.h - dy > 3) { r.y += dy; r.h -= dy; } }
            else if (resizeHandle === 'tr') { r.w = Math.max(3, r.w + dx); if (r.h - dy > 3) { r.y += dy; r.h -= dy; } }
            else if (resizeHandle === 'bl') { if (r.w - dx > 3) { r.x += dx; r.w -= dx; } r.h = Math.max(3, r.h + dy); }

            startX = pos.x;
            startY = pos.y;
            renderAnno(activeType);
            return;
        }
    });

    document.addEventListener('mouseup', function(e) {
        if (!activeType) return;
        const s = state[activeType];

        if (s.drawing) {
            const annoImg = document.getElementById('anno-img-' + activeType);
            const imgW = annoImg.clientWidth;
            const imgH = annoImg.clientHeight;
            const pos = getOverlayPos(e, activeType);

            const x = Math.min(startX, pos.x) / imgW * 100;
            const y = Math.min(startY, pos.y) / imgH * 100;
            const w = Math.abs(pos.x - startX) / imgW * 100;
            const h = Math.abs(pos.y - startY) / imgH * 100;

            if (w > 2 && h > 2) {
                s.rects.push({ x, y, w, h });
                s.selected = s.rects.length - 1;
            }

            s.drawing = false;
            const overlay = document.getElementById('anno-overlay-' + activeType);
            overlay.style.cursor = 'default';
            const preview = document.getElementById('draw-preview-' + activeType);
            if (preview) preview.remove();
            renderAnno(activeType);
        }

        isDragging = false;
        isResizing = false;
        resizeHandle = null;
        activeType = null;
    });
})();
