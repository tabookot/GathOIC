const App = {
    state: {
        selectedModel: null,
        file: null,
        generatedBlob: null
    },

    init() {
        this.populateModels();
        this.bindEvents();
        ImageProcessor.init();
        this.updateDropZoneState();
    },

    populateModels() {
        const select = document.getElementById('modelSelect');
        MODELS.forEach(model => {
            const option = document.createElement('option');
            option.value = model.id;
            option.textContent = `${model.name} (${model.year})`;
            select.appendChild(option);
        });
    },

    bindEvents() {
        // Выбор модели
        document.getElementById('modelSelect').addEventListener('change', (e) => {
            const modelId = e.target.value;
            this.state.selectedModel = MODELS.find(m => m.id === modelId) || null;
            this.updateModelInfo();
            this.updateDropZoneState();
            this.checkReady();
        });

        // Загрузка файла
        const dropZone = document.getElementById('dropZone');
        const fileInput = document.getElementById('fileInput');

        dropZone.addEventListener('click', () => {
            if (this.state.selectedModel) fileInput.click();
        });
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (this.state.selectedModel) dropZone.classList.add('dragover');
        });

        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length && this.state.selectedModel) {
                this.handleFile(e.dataTransfer.files[0]);
            }
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length) this.handleFile(e.target.files[0]);
            e.target.value = '';
        });

        // Изменение режима кадрирования
        document.querySelectorAll('input[name="fitMode"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                const mode = e.target.value;
                document.getElementById('bgColorContainer').classList.toggle('hidden', mode !== 'fit');
                document.getElementById('cropControls').classList.toggle('hidden', mode !== 'crop');
                ImageProcessor.render();
            });
        });

        document.getElementById('bgColor').addEventListener('input', () => ImageProcessor.render());

        // Crop контролы
        document.getElementById('moveLeft').addEventListener('click', () => this.moveCrop(-20, 0));
        document.getElementById('moveRight').addEventListener('click', () => this.moveCrop(20, 0));
        document.getElementById('zoomIn').addEventListener('click', () => this.zoomCrop(0.1));
        document.getElementById('zoomOut').addEventListener('click', () => this.zoomCrop(-0.1));

        // Генерация
        document.getElementById('generateBtn').addEventListener('click', () => this.generateZip());
        document.getElementById('downloadBtn').addEventListener('click', () => this.downloadZip());
    },

    updateDropZoneState() {
        const dropZone = document.getElementById('dropZone');
        const model = this.state.selectedModel;
        const p = dropZone.querySelector('p');

        if (model) {
            dropZone.style.opacity = '1';
            dropZone.style.pointerEvents = 'auto';
            p.innerHTML = 'Перетащите фото сюда<br>или нажмите для выбора файла';
        } else {
            dropZone.style.opacity = '0.5';
            dropZone.style.pointerEvents = 'none';
            p.innerHTML = '⚠️ Сначала выберите модель магнитолы выше';
        }
    },

    handleFile(file) {
        if (!this.state.selectedModel) {
            alert("Сначала выберите модель магнитолы!");
            return;
        }
        if (!file.type.startsWith('image/')) {
            alert("Пожалуйста, загрузите изображение.");
            return;
        }

        this.state.file = file;
        ImageProcessor.loadImage(file, this.state.selectedModel);
        document.getElementById('editorSection').classList.remove('hidden');
        document.getElementById('generateSection').classList.remove('hidden');
        
        document.getElementById('editorSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
        
        this.checkReady();
    },

    moveCrop(dx, dy) {
        ImageProcessor.offsetX += dx;
        ImageProcessor.offsetY += dy;
        ImageProcessor.render();
    },

    zoomCrop(delta) {
        ImageProcessor.scale = Math.max(0.5, Math.min(3, ImageProcessor.scale + delta));
        ImageProcessor.render();
    },

    updateModelInfo() {
        const m = this.state.selectedModel;
        if (!m) return;

        document.getElementById('dstSize').textContent = `${m.width} × ${m.height}`;
        document.getElementById('imgFormat').textContent = `BMP RGB565`;
        document.getElementById('fileCount').textContent = m.files.length;
        document.getElementById('mediaType').textContent = m.input === 'sd' ? 'SD-карта' : 'USB-накопитель';
        
        const approxBytes = 66 + (m.width * m.height * 2);
        document.getElementById('zipSize').textContent = `${(approxBytes / 1024).toFixed(0)} KB`;
    },

    updateSrcSize(w, h) {
        document.getElementById('srcSize').textContent = `${w} × ${h}`;
    },

    checkReady() {
        const ready = this.state.selectedModel && this.state.file;
        document.getElementById('generateBtn').disabled = !ready;
    },

    async generateZip() {
        const btn = document.getElementById('generateBtn');
        btn.textContent = "Обработка...";
        btn.disabled = true;

        try {
            // 1. Получаем BMP буфер
            const bmpData = ImageProcessor.generateBmpRgb565();
            
            // 2. Получаем текст инструкции для ZIP
            const instructionText = INSTRUCTIONS_TXT[this.state.selectedModel.instructionKey] || "Инструкция недоступна.";
            
            // 3. Собираем ZIP (передаем и данные и текст)
            const result = await ZipBuilder.build(this.state.selectedModel, bmpData, instructionText);
            this.state.generatedBlob = result.blob;

            // 4. Обновляем UI
            const m = this.state.selectedModel;
            document.getElementById('resDstSize').textContent = `${m.width} × ${m.height}`;
            document.getElementById('resFormat').textContent = `RGB565 / 16 bit`;
            document.getElementById('resFileCount').textContent = m.files.length;
            document.getElementById('zipPreview').textContent = `ZIP\n${result.tree}`;
            
            const instructionsHtml = INSTRUCTIONS[m.instructionKey] || "<p>Инструкция недоступна.</p>";
            document.getElementById('instructionsContent').innerHTML = instructionsHtml;

            document.getElementById('resultSection').classList.remove('hidden');
            document.getElementById('generateSection').classList.add('hidden');
            
            document.getElementById('resultSection').scrollIntoView({ behavior: 'smooth', block: 'start' });

        } catch (error) {
            console.error(error);
            alert("Произошла ошибка при генерации архива.");
        } finally {
            btn.textContent = "Создать ZIP";
            btn.disabled = false;
        }
    },

    downloadZip() {
        if (!this.state.generatedBlob || !this.state.selectedModel) return;
        const filename = `Gathers_Opening_${this.state.selectedModel.name}.zip`;
        ZipBuilder.download(this.state.generatedBlob, filename);
    }
};

// Запуск приложения
document.addEventListener('DOMContentLoaded', () => App.init());