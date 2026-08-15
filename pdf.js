const PdfGenerator = {
    // Ссылки на TTF шрифты с поддержкой кириллицы (DejaVu Sans)
    FONT_URL_REGULAR: 'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf',
    FONT_URL_BOLD: 'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans-Bold.ttf',

    // Загрузка локального изображения в формат Base64 для вставки в PDF
    getImageData(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                try {
                    resolve(canvas.toDataURL('image/jpeg', 0.7));
                } catch (e) {
                    reject(e);
                }
            };
            img.onerror = reject;
            img.src = url;
        });
    },

    // Загрузка и конвертация TTF шрифта в Base64 для jsPDF
    async fetchFontBase64(url) {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result.split(',')[1]);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
        } catch (e) {
            console.error("Font load failed", e);
            return null;
        }
    },

    // Программная генерация PDF с выделяемым текстом и ссылками
    async generatePdfBlob() {
        if (!window.jspdf) {
            console.error("jsPDF not loaded");
            return null;
        }
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'mm', 'a4');
        
        // Подгружаем шрифты
        const fontNormal = await this.fetchFontBase64(this.FONT_URL_REGULAR);
        const fontBold = await this.fetchFontBase64(this.FONT_URL_BOLD);
        
        if (fontNormal && fontBold) {
            doc.addFileToVFS('DejaVuSans.ttf', fontNormal);
            doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
            doc.addFileToVFS('DejaVuSans-Bold.ttf', fontBold);
            doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');
        } else {
            alert("Не удалось загрузить шрифты для PDF. Текст может отображаться некорректно.");
        }

        const pageW = 210, pageH = 297, margin = 15;
        let y = 20;
        
        const ensureSpace = (h) => {
            if (y + h > pageH - margin) {
                doc.addPage();
                y = margin;
            }
        };

        const addText = (text, size = 11, bold = false, color = [50, 50, 50], align = 'left') => {
            if (fontNormal) doc.setFont('DejaVuSans', bold ? 'bold' : 'normal');
            else doc.setFont('helvetica', bold ? 'bold' : 'normal');
            
            doc.setFontSize(size);
            doc.setTextColor(...color);
            const lines = doc.splitTextToSize(text, pageW - margin * 2);
            lines.forEach(line => {
                ensureSpace(size * 0.5);
                const x = align === 'center' ? pageW / 2 : margin;
                doc.text(line, x, y, { align: align });
                y += size * 0.45;
            });
            y += 2;
        };

        const addLink = (text, url, size = 11, align = 'left') => {
            if (fontNormal) doc.setFont('DejaVuSans', 'normal');
            else doc.setFont('helvetica', 'normal');
            
            doc.setFontSize(size);
            doc.setTextColor(6, 69, 173); // Синий цвет
            const lines = doc.splitTextToSize(text, pageW - margin * 2);
            lines.forEach(line => {
                ensureSpace(size * 0.5);
                const x = align === 'center' ? pageW / 2 : margin;
                doc.textWithLink(line, x, y, { url: url, align: align });
                y += size * 0.45;
            });
            y += 2;
            doc.setTextColor(50, 50, 50);
        };

        const addImage = async (url) => {
            try {
                const imgData = await this.getImageData(url);
                const imgW = 100; 
                const imgH = imgW * (9/16); 
                ensureSpace(imgH + 5);
                doc.addImage(imgData, 'JPEG', (pageW - imgW) / 2, y, imgW, imgH);
                y += imgH + 5;
            } catch (e) {
                console.error("Img load failed", e);
                addText("[Изображение недоступно]", 10, true, [200, 0, 0], 'center');
            }
        };

        // --- НАЧАЛО ФОРМИРОВАНИЯ PDF ---

        addText('Инструкция по установке стартовой заставки', 22, true, [230, 0, 18], 'center');
        
        addText('1. Структура файлов и совместимость', 16, true, [230, 0, 18]);
        addText('Штатные головные устройства (ГУ) Honda Gathers считывают стартовые заставки только из строго определенных папок в корне накопителя. В зависимости от модели ГУ и разрешения его экрана, структура может немного отличаться:');
        addText('• Папка Gathers: содержит файл Opening.GOP (разрешение 800×480, 16-bit RGB565). Используется для старых WVGA экранов.');
        addText('• Папка GathersOP: содержит файлы вида HD_*.GOP (1280×720, 24 или 32-bit RGB) для новых HD экранов, и/или WVGA_*.GOP (800×480, 16-bit RGB565).');
        
        addText('Универсальный набор файлов (как на официальном сайте Honda):', 12, true, [80, 80, 80]);
        addText('Gathers/\n    Opening.GOP\nGathersOP/\n    HD_*.GOP\n    WVGA_*.GOP', 10, false, [50, 50, 50]);
        
        addText('Если вы не знаете свою модель ГУ и какие именно файлы ей нужны, просто создайте эти 2 папки в корне носителя и скопируйте в них все 3 файла. Наличие лишних файлов не вызовет ошибок, так как магнитола проигнорирует неподходящие.');

        addText('Что такое формат .GOP?', 14, true, [80, 80, 80]);
        addText('Файл .GOP не является уникальным закрытым форматом. На самом деле это обычный несжатый графический файл BMP, у которого изменено расширение на .GOP. Вы можете создать его самостоятельно без специализированных программ.');

        addText('Как создать .GOP вручную из своей фотографии:', 12, true, [80, 80, 80]);
        addText('1. Откройте ваше фото в любом графическом редакторе (Photoshop, GIMP, Paint.NET и др.).');
        addText('2. Измените размер и обрежьте изображение: для HD экранов — 1280×720, для старых WVGA — 800×480.');
        addText('3. Сохраните изображение в формате BMP (Windows Bitmap). Для экранов 800×480 выберите глубину цвета 16 бит (RGB565 или R5G6B5), для 1280×720 — 24 или 32 бита.');
        addText('4. Переименуйте расширение сохраненного файла с .bmp на .gop (например, HD_mycar.bmp -> HD_mycar.GOP).');
        
        addText('Полные списки моделей и официальные инструкции доступны на сайте Honda:');
        addLink('• Список моделей и скачивание штатных заставок', 'https://www.honda.co.jp/navi/versionup/support/opimagedl/');
        addLink('• Официальная инструкция по загрузке', 'https://www.honda.co.jp/navi/versionup/support/opimagedl/dlflow.html');

        addText('2. Подготовка носителя', 16, true, [230, 0, 18]);
        
        addText('Совместимость по носителям:', 12, true, [80, 80, 80]);
        addText('• SD-карта: Модели 2015–2022 годов (VXM-165... VXM-247...).');
        addText('• USB-флешка: Модели 2023 года и новее (LXM-242..., VXM-264...).');

        addText('1. Возьмите чистую SD-карту или USB-флешку. Очистите носитель от лишних файлов (фото, музыка), чтобы магнитола не тратила время на их индексацию.');
        addText('2. Отформатируйте носитель в FAT32. Если носитель больше 32 ГБ, используйте сторонние программы, например Rufus.');
        addText('3. Создайте в корне носителя папку Gathers и/или GathersOP и скопируйте туда файлы заставок (.GOP).');

        addText('3. Загрузка в головное устройство (VXM-217VFNI)', 16, true, [230, 0, 18]);
        addText('Названия пунктов на других моделях могут отличаться, но логика одинакова.', 10, false, [120,120,120]);
        
        addText('1. Вставьте SD-карту (часто слот скрыт за экраном) или USB-накопитель в магнитолу. Включите зажигание (режим ACC), если оно было выключено, и дождитесь полной загрузки системы.');
        addText('2. На главном экране нажмите 設定/情報 (Настройки/Информация).');
        await addImage('img/01click.jpg');
        
        addText('3. В открывшемся меню выберите システム設定 (Системные настройки).');
        await addImage('img/02click.jpg');
        
        addText('4. Выберите пункт 起動画面設定 (Настройка стартового экрана).');
        await addImage('img/03click.jpg');
        
        addText('5. Откроется меню 起動画面変更 (Изменение стартового экрана). Выберите нужную заставку из списка и нажмите 決定 (Применить).');
        await addImage('img/05click.jpg');
        
        addText('6. Появится окно подтверждения 起動画面を選択中の画像に変更します。よろしいですか？. Нажмите はい (Да).');
        await addImage('img/06click.jpg');

        addText('Полезные советы', 16, true, [230, 0, 18]);
        addText('Магнитола позволяет загружать несколько заставок одновременно. Вы можете скопировать в папку GathersOP несколько файлов (например, HD_1.GOP, HD_2.GOP), и они все появятся в списке выбора.');

        addText('Веб-приложение Gathersss', 16, true, [230, 0, 18]);
        addText('Если у вас есть только фотография в формате JPG или PNG, вы можете автоматически подготовить все необходимые файлы с правильным форматированием (RGB565/BMP) и структурой папок с помощью веб-приложения:');
        addLink('https://tabookot.github.io/Gathersss/', 'https://tabookot.github.io/Gathersss/', 14, 'center');

        addText('Ссылки', 16, true, [230, 0, 18]);
        addLink('• RP Family Club - Honda Stepwgn (Telegram)', 'https://t.me/RPfamily_chat');
        addLink('• Смена заставки Gathers VXU-217NBi (N-WGN)', 'https://www.drive2.ru/l/732449567522369103/');
        addLink('• Смена заставки на магнитоле Gathers VXM-195VFi', 'https://www.drive2.ru/l/727809353574268663/');
        addLink('• Как поменять заставку на Gathers VXU-197SWi', 'https://www.drive2.ru/l/685246983585139044/');
        addLink('• Стартовый экран Gathers 197 (бонус 165)', 'https://www.drive2.ru/l/660455470279959093/');
        addLink('• Загрузочный экран магнитолы Gathers (VXM-165VFNi)', 'https://www.drive2.ru/l/558969172646690863/');

        return doc.output('blob');
    }
};