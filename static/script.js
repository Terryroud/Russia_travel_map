document.addEventListener('DOMContentLoaded', function() {
    const mapContainer = document.getElementById('russia-map');
    const visitedCountElement = document.getElementById('visited-count');
    const percentageElement = document.getElementById('percentage');
    const remainingElement = document.getElementById('remaining');
    const progressFill = document.getElementById('progress-fill');
    const visitedList = document.getElementById('visited-list');
    const resetButton = document.getElementById('reset-btn');
    const totalRegions = 83;
    let tooltip = null;

    // Загружаем данные с сервера
    function loadData() {
        fetch('/api/data')
            .then(response => response.json())
            .then(data => {
                updateUI(data);
            });
    }

    // Обновляем статистику
    function updateStatistics(statistics) {
        visitedCountElement.textContent = statistics.visited;
        percentageElement.textContent = `${statistics.percentage}%`;
        remainingElement.textContent = statistics.remaining;
        progressFill.style.width = `${statistics.percentage}%`;
    }

    // Обновляем список посещенных регионов
    function updateVisitedList(regions, regionNames) {
        visitedList.innerHTML = '';
        regions.forEach(regionId => {
            const li = document.createElement('li');
            li.textContent = regionNames[regionId] || regionId;
            visitedList.appendChild(li);
        });
    }

    // Обработка клика по региону
    function handleRegionClick(event) {
        const region = event.target;
        if (!region.classList.contains('region')) return;

        const regionId = region.getAttribute('data-id');

        fetch('/api/visit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ region_id: regionId })
        })
        .then(response => response.json())
        .then(data => {
            if (data.action === 'added') {
                region.classList.add('visited');
            } else {
                region.classList.remove('visited');
            }
            updateStatistics(data.statistics);
            updateVisitedList(data.visited_regions, window.regionNames);
        });
    }

    // Обновление всего UI
    function updateUI(data) {
        // Помечаем посещенные регионы
        data.visited_regions.forEach(regionId => {
            const region = document.querySelector(`[data-id="${regionId}"]`);
            if (region) {
                region.classList.add('visited');
            }
        });

        // Обновляем статистику
        const visitedCount = data.visited_regions.length;
        const percentage = ((visitedCount / totalRegions) * 100).toFixed(1);
        updateStatistics({
            visited: visitedCount,
            total: totalRegions,
            percentage: percentage,
            remaining: totalRegions - visitedCount
        });

        // Обновляем список
        updateVisitedList(data.visited_regions, window.regionNames || {});
    }

    // Создаем tooltip
    function createTooltip() {
        tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        document.body.appendChild(tooltip);
    }

    // Показываем tooltip
    function showTooltip(event, text) {
        if (!tooltip) createTooltip();
        tooltip.innerHTML = text;
        tooltip.style.display = 'block';
        tooltip.style.left = (event.pageX + 10) + 'px';
        tooltip.style.top = (event.pageY + 10) + 'px';
    }

    // Скрываем tooltip
    function hideTooltip() {
        if (tooltip) {
            tooltip.style.display = 'none';
        }
    }

    // Добавляем обработчики событий для регионов
    function addRegionEventListeners() {
        const regions = document.querySelectorAll('.region');
        regions.forEach(region => {
            region.addEventListener('mouseenter', (e) => {
                const regionName = region.getAttribute('data-name') || 'Регион';
                const regionId = region.getAttribute('data-id');
                showTooltip(e, `<strong>${regionName}</strong><br>ID: ${regionId}`);
            });

            region.addEventListener('mouseleave', hideTooltip);
        });
    }

    // Кнопка сброса
    resetButton.addEventListener('click', function() {
        if (confirm('Вы уверены, что хотите сбросить все данные? Это действие нельзя отменить.')) {
            fetch('/api/reset', {
                method: 'POST'
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Убираем все посещенные отметки
                    document.querySelectorAll('.region.visited').forEach(region => {
                        region.classList.remove('visited');
                    });
                    loadData();
                    alert('Данные успешно сброшены!');
                }
            });
        }
    });

    // Инициализация
    loadData();

    // Добавляем обработчик кликов на карту
    mapContainer.addEventListener('click', handleRegionClick);

    // Добавляем обработчики для tooltip после загрузки SVG
    setTimeout(addRegionEventListeners, 500);

        // Добавьте эти функции в конец файла, прямо перед последней скобкой });

    // Функция для автоматического уменьшения карты
//    function fitMapToContainer() {
//        const svg = document.querySelector('#russia-map svg');
//        if (!svg) return;
//
//        const container = document.getElementById('russia-map');
//        const scale = Math.min(
//            container.clientWidth / 1700,
//            container.clientHeight / 1550
//        ) * 0.9; // 90% от размера
//
//        svg.style.transform = `scale(${scale})`;
//        svg.style.transformOrigin = 'top left';
//
//        // Обновляем отображение масштаба если есть элемент
//        const zoomDisplay = document.getElementById('current-zoom');
//        if (zoomDisplay) {
//            zoomDisplay.textContent = `${Math.round(scale * 100)}%`;
//        }
//    }

        // Функция для автоматического уменьшения карты
    function fitMapToContainer() {
        const svg = document.querySelector('#russia-map svg');
        if (!svg) return;

        const container = document.getElementById('russia-map');

        // Убираем автоматическое масштабирование при загрузке
        // Просто устанавливаем 100%
        currentScale = 1;

        svg.style.transform = `scale(${currentScale})`;
        svg.style.transformOrigin = 'top left';

        // Обновляем отображение масштаба если есть элемент
        const zoomDisplay = document.getElementById('current-zoom');
        if (zoomDisplay) {
            zoomDisplay.textContent = `${Math.round(currentScale * 100)}%`;
        }
    }

    // Функции для масштабирования
    let currentScale = 1;

    function zoomIn() {
        currentScale *= 1.2;
        applyZoom();
    }

    function zoomOut() {
        currentScale /= 1.2;
        applyZoom();
    }

    function resetZoom() {
        currentScale = 1;
        applyZoom();
    }

    function applyZoom() {
        const svg = document.querySelector('#russia-map svg');
        if (svg) {
            svg.style.transform = `scale(${currentScale})`;
            svg.style.transformOrigin = 'top left';

            const zoomDisplay = document.getElementById('current-zoom');
            if (zoomDisplay) {
                zoomDisplay.textContent = `${Math.round(currentScale * 100)}%`;
            }
        }
    }

    // Добавьте обработчики для кнопок масштабирования
    document.getElementById('zoom-in')?.addEventListener('click', zoomIn);
    document.getElementById('zoom-out')?.addEventListener('click', zoomOut);
    document.getElementById('reset-view')?.addEventListener('click', resetZoom);

    // Вызываем подгонку карты после загрузки
    setTimeout(fitMapToContainer, 100);

    // Также подгоняем при изменении размера окна
    window.addEventListener('resize', fitMapToContainer);

        // Переменные для панорамирования
    let isPanning = false;
    let startX, startY;
    let translateX = 0, translateY = 0;
    let initialTranslateX = 0, initialTranslateY = 0;

    // Функция для включения/выключения панорамирования
    function initPanning() {
        const mapContainer = document.getElementById('russia-map');
        const svg = document.querySelector('#russia-map svg');

        if (!svg) return;

        // Начало перетаскивания
        mapContainer.addEventListener('mousedown', (e) => {
            if (e.target.closest('.zoom-controls') ||
                e.target.closest('.zoom-btn') ||
                e.target.closest('.reset-view-btn')) {
                return; // Не начинать панорамирование если кликнули на кнопки
            }

            isPanning = true;
            startX = e.clientX - translateX;
            startY = e.clientY - translateY;
            mapContainer.style.cursor = 'grabbing';
            e.preventDefault();
        });

        // Перетаскивание
        document.addEventListener('mousemove', (e) => {
            if (!isPanning) return;

            translateX = e.clientX - startX;
            translateY = e.clientY - startY;

            applyTransform();
            e.preventDefault();
        });

        // Завершение перетаскивания
        document.addEventListener('mouseup', () => {
            isPanning = false;
            mapContainer.style.cursor = 'default';
        });

        // Выход курсора за пределы
        mapContainer.addEventListener('mouseleave', () => {
            isPanning = false;
            mapContainer.style.cursor = 'default';
        });

        // Изменение курсора при наведении
        mapContainer.addEventListener('mouseenter', () => {
            if (!isPanning) {
                mapContainer.style.cursor = 'grab';
            }
        });
    }

    // Функция применения трансформации (масштаб + смещение)
    function applyTransform() {
        const svg = document.querySelector('#russia-map svg');
        if (svg) {
            svg.style.transform = `scale(${currentScale}) translate(${translateX}px, ${translateY}px)`;
            svg.style.transformOrigin = 'top left';
        }
    }

    // Обновленная функция applyZoom с учетом смещения
    function applyZoom() {
        applyTransform();

        const zoomDisplay = document.getElementById('current-zoom');
        if (zoomDisplay) {
            zoomDisplay.textContent = `${Math.round(currentScale * 100)}%`;
        }
    }

    // Обновленная функция resetZoom
    function resetZoom() {
        currentScale = 1;
        translateX = 0;
        translateY = 0;
        applyZoom();
    }

    // Инициализируем панорамирование после загрузки
    setTimeout(initPanning, 500);
});
