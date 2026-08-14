const ZipBuilder = {
    async build(filesData) {
        if (!window.JSZip) {
            alert("Ошибка: Библиотека JSZip не загружена!");
            return null;
        }

        const zip = new JSZip();
        let fileTree = "";

        // Текстовая инструкция в архив
        const txt = `ИНСТРУКЦИЯ ПО УСТАНОВКЕ Gathers\n\n1. Отформатируйте SD/USB в FAT32 (очистите от лишних файлов).\n2. Скопируйте папки Gathers и GathersOP в КОРЕНЬ носителя.\n3. Вставьте носитель в выключенную магнитолу.\n4. Включите зажигание.\n5. Меню: Настройки -> Система -> Настройка -> Открывающий экран.\n6. Выберите картинку и сохраните.`;
        zip.file("ИНСТРУКЦИЯ.txt", txt);
        fileTree += ` ├── ИНСТРУКЦИЯ.txt                 ✓\n`;

        filesData.forEach(item => {
            zip.file(item.path, item.data);
            fileTree += ` ├── ${item.path}                 ✓\n`;
        });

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