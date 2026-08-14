const ImageProcessor = {
    img: null,
    canvas: document.getElementById('canvas'),
    ctx: null,
    currentModel: null,
    scale: 1,
    offsetX: 0,
    offsetY: 0,

    init() {
        this.ctx = this.canvas.getContext('2d');
    },

    loadImage(file, model) {
        this.currentModel = model;
        const reader = new FileReader();
        reader.onload = (e) => {
            this.img = new Image();
            this.img.onload = () => {
                this.prepareCanvas();
                App.updateSrcSize(this.img.width, this.img.height);
                this.render();
            };
            this.img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    },

    prepareCanvas() {
        const w = this.currentModel.width;
        const h = this.currentModel.height;
        this.canvas.width = w;
        this.canvas.height = h;
        
        // Смена пропорций превью
        const wrapper = document.getElementById('previewWrapper');
        wrapper.style.aspectRatio = `${w} / ${h}`;
        wrapper.style.width = '100%';
        wrapper.style.maxWidth = w >= 1280 ? '600px' : '400px';
        
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
    },

    render() {
        if (!this.img) return;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const mode = document.querySelector('input[name="fitMode"]:checked').value;
        const bgColor = document.getElementById('bgColor').value;

        this.ctx.fillStyle = bgColor;
        this.ctx.fillRect(0, 0, w, h);

        const imgRatio = this.img.width / this.img.height;
        const canvasRatio = w / h;

        let drawWidth, drawHeight;

        if (mode === 'fill') {
            if (imgRatio > canvasRatio) {
                drawHeight = h;
                drawWidth = drawHeight * imgRatio;
            } else {
                drawWidth = w;
                drawHeight = drawWidth / imgRatio;
            }
            this.ctx.drawImage(this.img, (w - drawWidth) / 2, (h - drawHeight) / 2, drawWidth, drawHeight);
        } else if (mode === 'fit') {
            if (imgRatio > canvasRatio) {
                drawWidth = w;
                drawHeight = drawWidth / imgRatio;
            } else {
                drawHeight = h;
                drawWidth = drawHeight * imgRatio;
            }
            this.ctx.drawImage(this.img, (w - drawWidth) / 2, (h - drawHeight) / 2, drawWidth, drawHeight);
        } else if (mode === 'crop') {
            drawWidth = w * this.scale;
            drawHeight = drawWidth / imgRatio;
            // Ограничения чтобы картинка не "убежала"
            this.offsetX = Math.max(Math.min(this.offsetX, 0), w - drawWidth);
            this.offsetY = Math.max(Math.min(this.offsetY, 0), h - drawHeight);
            this.ctx.drawImage(this.img, this.offsetX, this.offsetY, drawWidth, drawHeight);
        }
    },

    // Кастомный энкодер BMP RGB565
    generateBmpRgb565() {
        const w = this.canvas.width;
        const h = this.canvas.height;
        const imageData = this.ctx.getImageData(0, 0, w, h).data;
        
        const rowSize = w * 2;
        const imageSize = rowSize * h;
        const headerSize = 14;
        const dibHeaderSize = 40;
        const bitMasksSize = 12;
        const pixelDataOffset = headerSize + dibHeaderSize + bitMasksSize;
        const fileSize = pixelDataOffset + imageSize;

        const buffer = new ArrayBuffer(fileSize);
        const view = new DataView(buffer);

        // BMP Header
        view.setUint8(0, 'B'.charCodeAt(0));
        view.setUint8(1, 'M'.charCodeAt(0));
        view.setUint32(2, fileSize, true);
        view.setUint32(6, 0, true);
        view.setUint32(10, pixelDataOffset, true);

        // DIB Header (BITMAPINFOHEADER)
        view.setUint32(14, dibHeaderSize, true);
        view.setInt32(18, w, true);
        view.setInt32(22, h, true);
        view.setUint16(26, 1, true); // Planes
        view.setUint16(28, 16, true); // BPP
        view.setUint32(30, 3, true); // Compression: BI_BITFIELDS
        view.setUint32(34, imageSize, true);
        view.setInt32(38, 2835, true); // X PPMM
        view.setInt32(42, 2835, true); // Y PPMM
        view.setUint32(46, 0, true);
        view.setUint32(50, 0, true);

        // Bit Masks (RGB565)
        view.setUint32(54, 0xF800, true); // Red
        view.setUint32(58, 0x07E0, true); // Green
        view.setUint32(62, 0x001F, true); // Blue

        // Pixel Data (Bottom-Up)
        let bufferIndex = pixelDataOffset;
        for (let y = h - 1; y >= 0; y--) {
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                const r = imageData[i] >> 3;
                const g = imageData[i + 1] >> 2;
                const b = imageData[i + 2] >> 3;
                
                const rgb565 = (r << 11) | (g << 5) | b;
                view.setUint16(bufferIndex, rgb565, true);
                bufferIndex += 2;
            }
            // Выравнивание строк до 4 байт (для 1280 и 800 не нужно, но для безопасности)
            const padding = (4 - (rowSize % 4)) % 4;
            bufferIndex += padding;
        }

        return new Uint8Array(buffer);
    }
};