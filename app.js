// Версия приложения (минор.мажор.билд).
// ПРАВИЛО: При полной перегенерации файла всегда увеличивай билд (последнее число) на 1.
// Билд никогда не обнуляется. Минор и мажор меняет только пользователь.
const APP_VERSION = '0.1.5';

const App = {
    state: {
        file: null,
        generatedBlob: null
    },

    init() {
        const versionEl = document.getElementById('appVersion');
        if (versionEl) versionEl.textContent = APP_VERSION;

        this.bindEvents();
        this.bindInstructions();
        ImageProcessor.init();
    },

    bindEvents() {
        const dropZone = document.getElementById('dropZone');
        const fileInput = document.getElementById('fileInput');

        dropZone.addEventListener('click', () => fileInput.click());
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });

        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length) this.handleFile(e.dataTransfer.files[0]);
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length) this.handleFile(e.target.files[0]);
            e.target.value = '';
        });

        document.querySelectorAll('input[name="fitMode"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                const mode = e.target.value;
                ImageProcessor.mode = mode;
                
                document.querySelectorAll('.radio-group label').forEach(l => l.classList.remove('active'));
                e.target.parentElement.classList.add('active');

                document.getElementById('bgColorContainer').classList.toggle('hidden', mode !== 'fit');
                document.getElementById('cropHint').classList.toggle('hidden', mode !== 'crop');
                
                if (mode === 'crop' && ImageProcessor.img) {
                    ImageProcessor.initCropFrame();
                }
                ImageProcessor.render();
            });
        });

        document.getElementById('bgColor').addEventListener('input', () => ImageProcessor.render());

        document.getElementById('generateBtn').addEventListener('click', () => this.generateZip());
        document.getElementById('downloadBtn').addEventListener('click', () => this.downloadZip());
        
        document.getElementById('downloadPdfBtn').addEventListener('click', () => this.downloadPdf());
    },

    bindInstructions() {
        document.querySelectorAll('.media-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.media-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                const media = e.target.dataset.media;
                document.getElementById('sd-list').classList.toggle('hidden', media !== 'sd');
                document.getElementById('usb-list').classList.toggle('hidden', media !== 'usb');
                document.querySelector('.sd-step').classList.toggle('hidden', media !== 'sd');
                document.querySelector('.usb-step').classList.toggle('hidden', media !== 'usb');
            });
        });
    },

    handleFile(file) {
        if (!file.type.startsWith('image/')) {
            alert("Пожалуйста, загрузите изображение.");
            return;
        }

        this.state.file = file;
        document.getElementById('editorSection').classList.remove('hidden');
        
        const fillRadio = document.querySelector('input[name="fitMode"][value="fill"]');
        if (fillRadio) {
            fillRadio.checked = true;
            ImageProcessor.mode = 'fill';
            document.querySelectorAll('.radio-group label').forEach(l => l.classList.remove('active'));
            fillRadio.parentElement.classList.add('active');
            document.getElementById('bgColorContainer').classList.add('hidden');
            document.getElementById('cropHint').classList.add('hidden');
        }

        ImageProcessor.loadImage(file);
        document.getElementById('generateSection').classList.remove('hidden');
        document.getElementById('editorSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    },

    updateSrcSize(w, h) {
        document.getElementById('srcSize').textContent = `${w} × ${h}`;
    },

    updateZipSize() {
        document.getElementById('zipSize').textContent = `2.8 MB`;
    },

    formatDate() {
        const d = new Date();
        const p = (n) => n.toString().padStart(2, '0');
        return `${p(d.getDate())}${p(d.getMonth() + 1)}${d.getFullYear().toString().slice(-2)}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
    },

    getBaseName() {
        if (!this.state.file) return this.formatDate();
        let name = this.state.file.name.split('.').slice(0, -1).join('.');
        name = name.replace(/[^a-zA-Z0-9_-]/g, '');
        if (name.length === 0 || name.length > 20) return this.formatDate();
        return name;
    },

    async downloadPdf() {
        const btn = document.getElementById('downloadPdfBtn');
        const originalText = btn.textContent;
        btn.textContent = "Генерация PDF...";
        btn.disabled = true;

        try {
            const blob = await PdfGenerator.generatePdfBlob();
            if (blob) {
                ZipBuilder.download(blob, "Gathers_Instruction.pdf");
            }
        } catch (e) {
            alert("Ошибка генерации PDF");
            console.error(e);
        } finally {
            btn.textContent = originalText;
            btn.disabled = false;
        }
    },

    async generateZip() {
        const btn = document.getElementById('generateBtn');
        btn.textContent = "Генерация файлов и PDF...";
        btn.disabled = true;

        try {
            const filesData = [];
            const baseName = this.getBaseName();

            filesData.push({
                path: 'Gathers/Opening.GOP',
                data: ImageProcessor.generateBmp(800, 480, 16)
            });

            filesData.push({
                path: `GathersOP/HD_${baseName}.GOP`,
                data: ImageProcessor.generateBmp(1280, 720, 24)
            });

            filesData.push({
                path: `GathersOP/WVGA_${baseName}.GOP`,
                data: ImageProcessor.generateBmp(800, 480, 16)
            });

            const pdfBlob = await PdfGenerator.generatePdfBlob();

            const result = await ZipBuilder.build(filesData, pdfBlob);
            this.state.generatedBlob = result.blob;

            document.getElementById('zipPreview').textContent = `ZIP\n${result.tree}`;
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
        if (!this.state.generatedBlob) return;
        const filename = `Gathers_Opening_Universal.zip`;
        ZipBuilder.download(this.state.generatedBlob, filename);
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());