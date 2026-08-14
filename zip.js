const ZipBuilder = {
    async build(model, bmpData, instructionText) {
        if (!window.JSZip) {
            alert("Ошибка: Библиотека JSZip не загружена!");
            return null;
        }

        const zip = new JSZip();
        let fileTree = "";

        // Добавляем текстовый файл с инструкцией в корень архива
        zip.file("ИНСТРУКЦИЯ.txt", instructionText);
        fileTree += ` ├── ИНСТРУКЦИЯ.txt                 ✓\n`;

        // Добавляем GOP файлы
        model.files.forEach(file => {
            zip.file(file.path, bmpData);
            fileTree += ` ├── ${file.path}                 ✓\n`;
        });

        // Генерируем Blob
        const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
        
        return {
            blob: blob,
            size: blob.size,
            tree: fileTree.trim()
        };
    },

    download(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
};