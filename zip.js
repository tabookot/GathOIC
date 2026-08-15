const ZipBuilder = {
    async build(filesData, pdfBlob) {
        if (!window.JSZip) {
            alert("Ошибка: Библиотека JSZip не загружена!");
            return null;
        }

        const zip = new JSZip();
        let fileTree = "";

        // Добавляем PDF инструкцию в корень архива
        if (pdfBlob) {
            zip.file("Instruction.pdf", pdfBlob);
            fileTree += ` ├── Instruction.pdf                 ✓\n`;
        }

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