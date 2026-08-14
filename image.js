const ImageProcessor = {
    img: null,
    canvas: null,
    ctx: null,
    mode: 'fill',
    imgBounds: { x: 0, y: 0, w: 0, h: 0 },
    crop: { x: 0, y: 0, w: 0, h: 0, action: null, startMX: 0, startMY: 0, startCX: 0, startCY: 0, startCW: 0, startCH: 0, handle: null },

    init() {
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.bindCanvasEvents();
    },

    loadImage(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.img = new Image();
            this.img.onload = () => {
                this.prepareCanvas(1280, 720);
                App.updateSrcSize(this.img.width, this.img.height);
                App.updateZipSize();
                this.calculateImgBounds();
                if (this.mode === 'crop') this.initCropFrame();
                requestAnimationFrame(() => this.render());
            };
            this.img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    },

    prepareCanvas(w, h) {
        this.canvas.width = w;
        this.canvas.height = h;
        const wrapper = document.getElementById('previewWrapper');
        wrapper.style.aspectRatio = `${w} / ${h}`;
        wrapper.style.width = '100%';
        wrapper.style.maxWidth = '600px';
    },

    calculateImgBounds() {
        const cw = this.canvas.width;
        const ch = this.canvas.height;
        const imgRatio = this.img.width / this.img.height;
        const canvasRatio = cw / ch;

        let dw, dh;
        if (imgRatio > canvasRatio) {
            dw = cw;
            dh = cw / imgRatio;
        } else {
            dh = ch;
            dw = ch * imgRatio;
        }
        this.imgBounds = {
            x: (cw - dw) / 2,
            y: (ch - dh) / 2,
            w: dw,
            h: dh
        };
    },

    initCropFrame() {
        this.calculateImgBounds();
        const b = this.imgBounds;
        if (b.w === 0 || b.h === 0) return;

        const targetAR = 1280 / 720; // 16:9

        if (this.img.width > 1280 && this.img.height > 720) {
            // Картинка строго больше целевого размера.
            // Делаем кадр, который соответствует ровно 1280*720 пикселям оригинала.
            const scaleX = b.w / this.img.width;
            const scaleY = b.h / this.img.height;
            this.crop.w = 1280 * scaleX;
            this.crop.h = 720 * scaleY;
        } else {
            // Картинка меньше или равна целевому размеру.
            // Делаем кадр на 10% меньше размера картинки на холсте.
            let maxW = b.w * 0.9;
            let maxH = b.h * 0.9;
            
            if (maxW / maxH > targetAR) {
                this.crop.h = maxH;
                this.crop.w = this.crop.h * targetAR;
            } else {
                this.crop.w = maxW;
                this.crop.h = this.crop.w / targetAR;
            }
        }

        // Центрируем рамку в пределах картинки
        this.crop.x = b.x + (b.w - this.crop.w) / 2;
        this.crop.y = b.y + (b.h - this.crop.h) / 2;
    },

    render() {
        if (!this.img || !this.ctx || !this.img.width) return;
        const cw = this.canvas.width;
        const ch = this.canvas.height;
        const bgColor = document.getElementById('bgColor').value;

        this.ctx.fillStyle = bgColor;
        this.ctx.fillRect(0, 0, cw, ch);

        if (this.mode === 'crop') {
            this.ctx.drawImage(this.img, this.imgBounds.x, this.imgBounds.y, this.imgBounds.w, this.imgBounds.h);
            this.drawCropOverlay();
        } else {
            const imgRatio = this.img.width / this.img.height;
            const canvasRatio = cw / ch;
            let dw, dh;

            if (this.mode === 'fill') {
                if (imgRatio > canvasRatio) { dh = ch; dw = dh * imgRatio; } 
                else { dw = cw; dh = dw / imgRatio; }
            } else if (this.mode === 'fit') {
                if (imgRatio > canvasRatio) { dw = cw; dh = dw / imgRatio; } 
                else { dh = ch; dw = dh * imgRatio; }
            }
            this.ctx.drawImage(this.img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        }
    },

    drawCropOverlay() {
        const c = this.crop;
        const cw = this.canvas.width;
        const ch = this.canvas.height;

        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        this.ctx.fillRect(0, 0, cw, c.y);
        this.ctx.fillRect(0, c.y + c.h, cw, ch - (c.y + c.h));
        this.ctx.fillRect(0, c.y, c.x, c.h);
        this.ctx.fillRect(c.x + c.w, c.y, cw - (c.x + c.w), c.h);

        this.ctx.strokeStyle = '#cc0000';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(c.x, c.y, c.w, c.h);

        const hs = 20;
        this.ctx.fillStyle = '#cc0000';
        this.ctx.fillRect(c.x - hs/2, c.y - hs/2, hs, hs);
        this.ctx.fillRect(c.x + c.w - hs/2, c.y - hs/2, hs, hs);
        this.ctx.fillRect(c.x - hs/2, c.y + c.h - hs/2, hs, hs);
        this.ctx.fillRect(c.x + c.w - hs/2, c.y + c.h - hs/2, hs, hs);
    },

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    },

    bindCanvasEvents() {
        this.canvas.addEventListener('mousedown', (e) => this.onCropStart(e));
        this.canvas.addEventListener('mousemove', (e) => this.onCropMove(e));
        this.canvas.addEventListener('mouseup', () => this.crop.action = null);
        this.canvas.addEventListener('mouseleave', () => this.crop.action = null);
        
        this.canvas.addEventListener('touchstart', (e) => { e.preventDefault(); this.onCropStart(e.touches[0]); });
        this.canvas.addEventListener('touchmove', (e) => { e.preventDefault(); this.onCropMove(e.touches[0]); });
        this.canvas.addEventListener('touchend', () => this.crop.action = null);
    },

    onCropStart(e) {
        if (this.mode !== 'crop') return;
        const { x, y } = this.getMousePos(e);
        const c = this.crop;
        const tolerance = 40;

        let handle = null;
        if (Math.abs(x - c.x) < tolerance && Math.abs(y - c.y) < tolerance) handle = 'tl';
        else if (Math.abs(x - (c.x + c.w)) < tolerance && Math.abs(y - c.y) < tolerance) handle = 'tr';
        else if (Math.abs(x - c.x) < tolerance && Math.abs(y - (c.y + c.h)) < tolerance) handle = 'bl';
        else if (Math.abs(x - (c.x + c.w)) < tolerance && Math.abs(y - (c.y + c.h)) < tolerance) handle = 'br';
        else if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) handle = 'move';

        if (handle) {
            this.crop.action = handle;
            this.crop.startMX = x;
            this.crop.startMY = y;
            this.crop.startCX = c.x;
            this.crop.startCY = c.y;
            this.crop.startCW = c.w;
            this.crop.startCH = c.h;
        }
    },

    onCropMove(e) {
        if (this.mode !== 'crop' || !this.crop.action) return;
        const { x, y } = this.getMousePos(e);
        const dx = x - this.crop.startMX;
        const dy = y - this.crop.startMY;
        const c = this.crop;
        const b = this.imgBounds;
        const ar = 1280 / 720; // 16:9

        if (this.crop.action === 'move') {
            c.x = this.crop.startCX + dx;
            c.y = this.crop.startCY + dy;
            c.x = Math.max(b.x, Math.min(c.x, b.x + b.w - c.w));
            c.y = Math.max(b.y, Math.min(c.y, b.y + b.h - c.h));
        } else {
            let newW = this.crop.startCW;
            let newH = this.crop.startCH;
            let newX = this.crop.startCX;
            let newY = this.crop.startCY;

            if (this.crop.action === 'br') {
                newW = this.crop.startCW + dx;
                newH = newW / ar;
            } else if (this.crop.action === 'bl') {
                newW = this.crop.startCW - dx;
                newH = newW / ar;
                newX = this.crop.startCX + (this.crop.startCW - newW);
            } else if (this.crop.action === 'tr') {
                newH = this.crop.startCH + dy;
                newW = newH * ar;
                newY = this.crop.startCY + (this.crop.startCH - newH);
            } else if (this.crop.action === 'tl') {
                newH = this.crop.startCH - dy;
                newW = newH * ar;
                newX = this.crop.startCX + (this.crop.startCW - newW);
                newY = this.crop.startCY + (this.crop.startCH - newH);
            }

            if (newW < 50) {
                newW = 50;
                newH = newW / ar;
            }

            if (newX < b.x) {
                newW -= (b.x - newX);
                newH = newW / ar;
                newX = b.x;
                if (this.crop.action === 'tl' || this.crop.action === 'bl') {
                    newY = this.crop.startCY + (this.crop.startCH - newH);
                }
            }
            if (newY < b.y) {
                newH -= (b.y - newY);
                newW = newH * ar;
                newY = b.y;
                if (this.crop.action === 'tl' || this.crop.action === 'tr') {
                    newX = this.crop.startCX + (this.crop.startCW - newW);
                }
            }
            if (newX + newW > b.x + b.w) {
                newW = b.x + b.w - newX;
                newH = newW / ar;
                if (this.crop.action === 'tl' || this.crop.action === 'tr') {
                    newY = this.crop.startCY + (this.crop.startCH - newH);
                }
            }
            if (newY + newH > b.y + b.h) {
                newH = b.y + b.h - newY;
                newW = newH * ar;
                if (this.crop.action === 'tl' || this.crop.action === 'bl') {
                    newX = this.crop.startCX + (this.crop.startCW - newW);
                }
            }

            c.x = newX;
            c.y = newY;
            c.w = newW;
            c.h = newH;
        }
        this.render();
    },

    generateBmp(targetW, targetH, bitDepth) {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = targetW;
        tempCanvas.height = targetH;
        const tempCtx = tempCanvas.getContext('2d');
        
        const bgColor = document.getElementById('bgColor').value;
        tempCtx.fillStyle = bgColor;
        tempCtx.fillRect(0, 0, targetW, targetH);

        if (this.mode === 'crop' && this.crop.w > 0) {
            const scaleX = this.img.width / this.imgBounds.w;
            const scaleY = this.img.height / this.imgBounds.h;
            
            const srcX = (this.crop.x - this.imgBounds.x) * scaleX;
            const srcY = (this.crop.y - this.imgBounds.y) * scaleY;
            const srcW = this.crop.w * scaleX;
            const srcH = this.crop.h * scaleY;

            tempCtx.drawImage(this.img, srcX, srcY, srcW, srcH, 0, 0, targetW, targetH);
        } else {
            const imgRatio = this.img.width / this.img.height;
            const canvasRatio = targetW / targetH;
            let dw, dh;

            if (this.mode === 'fill') {
                if (imgRatio > canvasRatio) { dh = targetH; dw = dh * imgRatio; } 
                else { dw = targetW; dh = dw / imgRatio; }
            } else {
                if (imgRatio > canvasRatio) { dw = targetW; dh = dw / imgRatio; } 
                else { dh = targetH; dw = dh * imgRatio; }
            }
            tempCtx.drawImage(this.img, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
        }

        const imageData = tempCtx.getImageData(0, 0, targetW, targetH).data;
        const rowSizeUnpadded = targetW * (bitDepth === 16 ? 2 : 3);
        const rowSize = Math.floor((rowSizeUnpadded + 3) / 4) * 4;
        const imageSize = rowSize * targetH;
        const headerSize = 14;
        const dibHeaderSize = 40;
        const is16bit = bitDepth === 16;
        const bitMasksSize = is16bit ? 12 : 0;
        const pixelDataOffset = headerSize + dibHeaderSize + bitMasksSize;
        const fileSize = pixelDataOffset + imageSize;

        const buffer = new ArrayBuffer(fileSize);
        const view = new DataView(buffer);

        view.setUint8(0, 'B'.charCodeAt(0));
        view.setUint8(1, 'M'.charCodeAt(0));
        view.setUint32(2, fileSize, true);
        view.setUint32(6, 0, true);
        view.setUint32(10, pixelDataOffset, true);

        view.setUint32(14, dibHeaderSize, true);
        view.setInt32(18, targetW, true);
        view.setInt32(22, targetH, true);
        view.setUint16(26, 1, true);
        view.setUint16(28, bitDepth, true);
        view.setUint32(30, is16bit ? 3 : 0, true);
        view.setUint32(34, imageSize, true);
        view.setInt32(38, 2835, true);
        view.setInt32(42, 2835, true);
        view.setUint32(46, 0, true);
        view.setUint32(50, 0, true);

        let bufferIndex = pixelDataOffset;

        if (is16bit) {
            view.setUint32(54, 0xF800, true);
            view.setUint32(58, 0x07E0, true);
            view.setUint32(62, 0x001F, true);
            for (let y = targetH - 1; y >= 0; y--) {
                for (let x = 0; x < targetW; x++) {
                    const i = (y * targetW + x) * 4;
                    const r = imageData[i] >> 3;
                    const g = imageData[i + 1] >> 2;
                    const b = imageData[i + 2] >> 3;
                    const rgb565 = (r << 11) | (g << 5) | b;
                    view.setUint16(bufferIndex, rgb565, true);
                    bufferIndex += 2;
                }
                const padding = rowSize - rowSizeUnpadded;
                for (let p = 0; p < padding; p++) view.setUint8(bufferIndex++, 0);
            }
        } else {
            for (let y = targetH - 1; y >= 0; y--) {
                for (let x = 0; x < targetW; x++) {
                    const i = (y * targetW + x) * 4;
                    view.setUint8(bufferIndex++, imageData[i + 2]);
                    view.setUint8(bufferIndex++, imageData[i + 1]);
                    view.setUint8(bufferIndex++, imageData[i]);
                }
                const padding = rowSize - rowSizeUnpadded;
                for (let p = 0; p < padding; p++) view.setUint8(bufferIndex++, 0);
            }
        }
        return new Uint8Array(buffer);
    }
};