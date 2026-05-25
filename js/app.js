document.addEventListener('DOMContentLoaded', function() {

    // ── Elements ──────────────────────────────────────────────────────────────
    var menuToggle      = document.getElementById('menu-toggle');
    var menuClose       = document.getElementById('menu-close');
    var sidebar         = document.getElementById('sidebar');
    var sidebarOverlay  = document.getElementById('sidebar-overlay');
    var navLinks        = document.querySelectorAll('.nav-link');

    var tryOnModal      = document.getElementById('try-on-modal');
    var closeModalBtn   = document.getElementById('close-modal-btn');
    var mapBtn          = document.getElementById('map-btn');
    var mapModal        = document.getElementById('map-modal');
    var closeMapBtn     = document.getElementById('close-map-btn');

    var uploadPromptArea  = document.getElementById('upload-prompt-area');
    var uploadGalleryBtn  = document.getElementById('upload-gallery-btn');
    var photoInput        = document.getElementById('photo-input');
    var openCameraBtn     = document.getElementById('open-camera-btn');
    var shadeSelectedHint = document.getElementById('shade-selected-hint');

    var cameraCaptureArea = document.getElementById('camera-capture-area');
    var webcamEl          = document.getElementById('webcam');
    var captureBtn        = document.getElementById('capture-btn');
    var switchCamBtn      = document.getElementById('switch-cam-btn');
    var closeCameraBtn    = document.getElementById('close-camera-btn');

    var photoPreviewArea  = document.getElementById('photo-preview-area');
    var userPhoto         = document.getElementById('user-photo');
    var changePhotoBtn    = document.getElementById('change-photo-btn');
    var retakePhotoBtn    = document.getElementById('retake-photo-btn');
    var selectShadeHint   = document.getElementById('select-shade-hint');

    var aiResultWrapper   = document.getElementById('ai-result-wrapper');
    var aiResultLoading   = document.getElementById('ai-result-loading');
    var aiResultImg       = document.getElementById('ai-result-img');
    var aiResultError     = document.getElementById('ai-result-error');
    var aiResultControls  = document.getElementById('ai-result-controls');
    var downloadAiBtn     = document.getElementById('download-ai-btn');
    var tryAgainBtn       = document.getElementById('try-again-btn');

    var categoriesContainer  = document.getElementById('categories-container');
    var shadesContainer      = document.getElementById('shades-container');
    var shadeHeader          = document.querySelector('.shade-header');
    var currentCategoryLabel = document.getElementById('current-category-label');
    var resultsPanel         = document.getElementById('results-panel');
    var productsTab          = document.getElementById('products-tab');
    var tutorialsTab         = document.getElementById('tutorials-tab');
    var tabBtns              = document.querySelectorAll('.tab-btn');

    // ── State ─────────────────────────────────────────────────────────────────
    var currentStream      = null;
    var usingFrontCamera   = true;
    var currentPhotoBase64 = null;
    var currentColorHex    = null;
    var currentColorName   = null;

    // ── Sidebar ───────────────────────────────────────────────────────────────
    function toggleSidebar(open) {
        sidebar.classList.toggle('open', open);
        sidebarOverlay.classList.toggle('open', open);
        var bangs = document.querySelector('.bangs-container');
        if (bangs) bangs.classList.toggle('behind', open);
    }

    menuToggle.addEventListener('click', function() { toggleSidebar(true); });
    menuClose.addEventListener('click',  function() { toggleSidebar(false); });
    sidebarOverlay.addEventListener('click', function() { toggleSidebar(false); });
    navLinks.forEach(function(link) {
        link.addEventListener('click', function() { toggleSidebar(false); });
    });

    // ── Map ───────────────────────────────────────────────────────────────────
    mapBtn.addEventListener('click', function() { mapModal.classList.remove('hidden'); });
    closeMapBtn.addEventListener('click', function() { mapModal.classList.add('hidden'); });

    // ── Try-On Modal ──────────────────────────────────────────────────────────
    var startBtnBangs = document.getElementById('start-btn-bangs');
    if (startBtnBangs) {
        startBtnBangs.addEventListener('click', function(e) {
            e.stopPropagation();
            openTryOnModal();
        });
    }
    var bangsContainer = document.querySelector('.bangs-container');
    if (bangsContainer) {
        bangsContainer.addEventListener('click', function() { openTryOnModal(); });
    }
    closeModalBtn.addEventListener('click', closeTryOnModal);

    function openTryOnModal(categoryId, shadeId) {
        tryOnModal.classList.remove('hidden');
        showSection('upload');
        if (categoryId && shadeId) {
            setTimeout(function() {
                var catEl = document.querySelector('.color-item[data-id="' + categoryId + '"]');
                if (catEl) catEl.click();
                setTimeout(function() {
                    var shadeEl = document.querySelector('.shade-item[data-id="' + shadeId + '"]');
                    if (shadeEl) shadeEl.click();
                }, 100);
            }, 300);
        }
    }

    function closeTryOnModal() {
        tryOnModal.classList.add('hidden');
        stopCameraStream();
        currentPhotoBase64 = null;
        showSection('upload');
    }

    // ── Section states: upload | camera | preview | generating | result | error
    function showSection(section) {
        uploadPromptArea.classList.toggle('hidden',  section !== 'upload');
        cameraCaptureArea.classList.toggle('hidden', section !== 'camera');
        photoPreviewArea.classList.toggle('hidden',  section !== 'preview');

        var isAI = (section === 'generating' || section === 'result' || section === 'error');
        aiResultWrapper.classList.toggle('hidden', !isAI);

        if (section === 'generating') {
            aiResultLoading.classList.remove('hidden');
            aiResultImg.classList.add('hidden');
            aiResultError.classList.add('hidden');
            aiResultControls.classList.add('hidden');
        } else if (section === 'result') {
            aiResultLoading.classList.add('hidden');
            aiResultImg.classList.remove('hidden');
            aiResultError.classList.add('hidden');
            aiResultControls.classList.remove('hidden');
        } else if (section === 'error') {
            aiResultLoading.classList.add('hidden');
            aiResultImg.classList.add('hidden');
            aiResultError.classList.remove('hidden');
            aiResultControls.classList.remove('hidden');
        }
    }

    // ── Photo upload ──────────────────────────────────────────────────────────
    // API key toggle
    var apiKeyInput  = document.getElementById('api-key-input');
    var apiKeyToggle = document.getElementById('api-key-toggle');
    if (apiKeyToggle && apiKeyInput) {
        apiKeyToggle.addEventListener('click', function() {
            var isHidden = apiKeyInput.type === 'password';
            apiKeyInput.type = isHidden ? 'text' : 'password';
            apiKeyToggle.querySelector('i').className = isHidden ? 'ph ph-eye-slash' : 'ph ph-eye';
        });
    }

    uploadGalleryBtn.addEventListener('click', function() { photoInput.click(); });
    photoInput.addEventListener('change', function(e) {
        var file = e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function(ev) {
            var dataUrl = ev.target.result;
            currentPhotoBase64 = dataUrl.split(',')[1];
            userPhoto.src = dataUrl;
            photoInput.value = '';
            showSection('preview');
            syncHints();
            if (currentColorHex && currentColorName) generateAILook();
        };
        reader.readAsDataURL(file);
    });

    changePhotoBtn.addEventListener('click', function() { photoInput.click(); });
    retakePhotoBtn.addEventListener('click', openCameraCapture);

    // ── Camera ────────────────────────────────────────────────────────────────
    openCameraBtn.addEventListener('click', openCameraCapture);

    function openCameraCapture() {
        showSection('camera');
        startCameraStream();
    }

    function startCameraStream() {
        stopCameraStream();
        navigator.mediaDevices.getUserMedia({
            video: { facingMode: usingFrontCamera ? 'user' : 'environment' }
        }).then(function(stream) {
            currentStream = stream;
            webcamEl.srcObject = stream;
            webcamEl.style.transform = usingFrontCamera ? 'scaleX(-1)' : 'scaleX(1)';
        }).catch(function(err) {
            console.error('Camera error:', err);
            showSection('upload');
            alert('Could not access camera. Please upload a photo instead.');
        });
    }

    function stopCameraStream() {
        if (currentStream) {
            currentStream.getTracks().forEach(function(t) { t.stop(); });
            currentStream = null;
        }
        webcamEl.srcObject = null;
    }

    captureBtn.addEventListener('click', function() {
        var canvas = document.createElement('canvas');
        canvas.width  = webcamEl.videoWidth;
        canvas.height = webcamEl.videoHeight;
        var ctx = canvas.getContext('2d');
        if (usingFrontCamera) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
        ctx.drawImage(webcamEl, 0, 0);
        var dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        currentPhotoBase64 = dataUrl.split(',')[1];
        userPhoto.src = dataUrl;
        stopCameraStream();
        showSection('preview');
        syncHints();
        if (currentColorHex && currentColorName) generateAILook();
    });

    switchCamBtn.addEventListener('click', function() {
        usingFrontCamera = !usingFrontCamera;
        startCameraStream();
    });

    closeCameraBtn.addEventListener('click', function() {
        stopCameraStream();
        showSection(currentPhotoBase64 ? 'preview' : 'upload');
    });

    // ── Hints ─────────────────────────────────────────────────────────────────
    function syncHints() {
        if (selectShadeHint)   selectShadeHint.classList.toggle('hidden',   !!currentColorHex);
        if (shadeSelectedHint) shadeSelectedHint.classList.toggle('hidden', !currentColorHex);
    }

    // ── Hair illustration swap by category ───────────────────────────────────
    var hairImageMap = {
        'red':    'images/hair_red.png',
        'blue':   'images/hair_blue.png',
        'green':  'images/hair_green.png',
        'purple': 'images/hair_purple.png',
        'pink':   'images/hair_purple.png'  // closest match
    };

    function setHairImage(categoryId) {
        var src = hairImageMap[categoryId] || 'images/white_bangs.png';
        document.querySelectorAll('.bang-half, .bang-glow').forEach(function(el) {
            el.style.backgroundImage = 'url("' + src + '")';
        });
    }

// ── Theme colour ──────────────────────────────────────────────────────────
    function applyThemeColor(hex) {
        var r = parseInt(hex.slice(1,3), 16);
        var g = parseInt(hex.slice(3,5), 16);
        var b = parseInt(hex.slice(5,7), 16);

        // Dark version for background
        var bgR = Math.round(r * 0.12);
        var bgG = Math.round(g * 0.12);
        var bgB = Math.round(b * 0.12);

        document.body.style.transition = 'background-color 0.7s ease';
        document.body.style.backgroundColor = 'rgb(' + bgR + ',' + bgG + ',' + bgB + ')';
        document.body.style.backgroundAttachment = 'fixed';
        document.body.style.backgroundImage =
            'radial-gradient(at 70% 0%, rgba(' + r + ',' + g + ',' + b + ',0.2) 0px, transparent 60%),' +
            'radial-gradient(at 0% 80%, rgba(' + r + ',' + g + ',' + b + ',0.1) 0px, transparent 60%),' +
            'radial-gradient(at 100% 100%, rgba(' + r + ',' + g + ',' + b + ',0.08) 0px, transparent 50%)';

        // Lighter version for accent
        var aR = Math.min(255, Math.round(r * 0.7 + 80));
        var aG = Math.min(255, Math.round(g * 0.7 + 80));
        var aB = Math.min(255, Math.round(b * 0.7 + 80));
        var root = document.documentElement;
        root.style.setProperty('--accent', 'rgb(' + aR + ',' + aG + ',' + aB + ')');
        root.style.setProperty('--accent-hover', 'rgb(' + Math.max(0,aR-30) + ',' + Math.max(0,aG-30) + ',' + Math.max(0,aB-30) + ')');

        // Hair image is swapped on category select (setHairImage), nothing to do here
    }

    // ── AI generation ─────────────────────────────────────────────────────────
    function generateAILook() {
        if (!currentPhotoBase64 || !currentColorHex || !currentColorName) return;
        showSection('generating');
        window.GeminiHair.generateHairColorImage(currentPhotoBase64, currentColorName, currentColorHex)
            .then(function(url) {
                aiResultImg.src = url;
                showSection('result');
            })
            .catch(function(err) {
                console.error('Gemini error:', err);
                var msg = err.message || '';
                var text;
                if (!document.getElementById('api-key-input') || !document.getElementById('api-key-input').value.trim()) {
                    text = 'Enter your Gemini API key in the field below.';
                } else if (msg.indexOf('quota') !== -1 || msg.indexOf('Quota') !== -1 || msg.indexOf('RESOURCE_EXHAUSTED') !== -1) {
                    text = 'API quota exceeded. Enable billing at aistudio.google.com';
                } else if (msg.indexOf('API key') !== -1 || msg.indexOf('API_KEY') !== -1 || msg.indexOf('401') !== -1) {
                    text = 'Invalid API key. Check your key at aistudio.google.com';
                } else if (msg.indexOf('Enter') !== -1) {
                    text = msg;
                } else {
                    text = 'Error: ' + (msg || 'unknown error');
                }
                aiResultError.textContent = text;
                showSection('error');
            });
    }

    downloadAiBtn.addEventListener('click', function() {
        var a = document.createElement('a');
        a.href = aiResultImg.src;
        a.download = 'hair-color-look.png';
        a.click();
    });

    tryAgainBtn.addEventListener('click', function() {
        currentPhotoBase64 = null;
        userPhoto.src = '';
        showSection('upload');
        syncHints();
    });

    // ── Tabs ──────────────────────────────────────────────────────────────────
    tabBtns.forEach(function(btn) {
        btn.addEventListener('click', function(e) {
            tabBtns.forEach(function(b) { b.classList.remove('active'); });
            e.target.classList.add('active');
            var targetId = e.target.getAttribute('data-target');
            document.querySelectorAll('.tab-content').forEach(function(tc) { tc.classList.add('hidden'); });
            var target = document.getElementById(targetId);
            if (target) target.classList.remove('hidden');
        });
    });

    // ── Landing page ──────────────────────────────────────────────────────────
    function makeProductCard(prod) {
        return '<a class="product-card" href="' + prod.link + '" target="_blank" rel="noopener noreferrer">' +
            '<img src="' + prod.img + '" alt="' + prod.name + '" class="product-image" onerror="this.src=\'https://placehold.co/150x150?text=No+Image\'">' +
            '<span class="product-brand">' + prod.brand + '</span>' +
            '<span class="product-name">'  + prod.name  + '</span>' +
            '<div class="product-buy">Buy</div></a>';
    }

    function makeVideoCard(vid) {
        return '<div class="tutorial-card">' +
            '<iframe class="tutorial-video" src="https://www.youtube.com/embed/' + vid.videoId + '" title="' + vid.title + '" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>' +
            '<div class="tutorial-info"><h3 class="tutorial-title">' + vid.title + '</h3></div></div>';
    }

    function populateLandingPage() {
        var data = window.hairColorData;
        if (!data) return;

        var colorsGrid = document.getElementById('landing-colors-grid');
        if (colorsGrid) colorsGrid.innerHTML = data.landingColors.map(makeProductCard).join('');

        var bleachingGrid = document.getElementById('landing-bleaching-grid');
        if (bleachingGrid) bleachingGrid.innerHTML = data.landingBleaching.map(makeProductCard).join('');

        var careGrid = document.getElementById('landing-care-grid');
        if (careGrid) careGrid.innerHTML = data.landingCare.map(makeVideoCard).join('');

        var inspirationGrid = document.getElementById('landing-inspiration-grid');
        if (inspirationGrid && data.inspirationGallery) {
            inspirationGrid.innerHTML = data.inspirationGallery.map(function(item) {
                return '<div class="inspiration-card">' +
                    '<img src="' + item.img + '" alt="' + item.name + '" loading="lazy">' +
                    '<div class="inspiration-overlay"><h3>' + item.name + '</h3>' +
                    '<button class="primary-btn try-look-btn" data-category="' + item.categoryId + '" data-shade="' + item.shadeId + '">' +
                    '<i class="ph ph-sparkle"></i> Try Color</button></div></div>';
            }).join('');

            document.querySelectorAll('.try-look-btn').forEach(function(btn) {
                btn.addEventListener('click', function(e) {
                    openTryOnModal(
                        e.currentTarget.getAttribute('data-category'),
                        e.currentTarget.getAttribute('data-shade')
                    );
                });
            });
        }
    }

    // ── Control panel ─────────────────────────────────────────────────────────
    function renderCategories() {
        var data = window.hairColorData;
        if (!data) return;
        categoriesContainer.innerHTML = '';
        data.categories.forEach(function(category) {
            var div = document.createElement('div');
            div.className = 'color-item';
            div.setAttribute('data-id', category.id);
            div.innerHTML = '<div class="color-swatch" style="background-color:' + category.colorHex + '"></div><span>' + category.name + '</span>';
            div.addEventListener('click', function() {
                document.querySelectorAll('#categories-container .color-item').forEach(function(el) { el.classList.remove('active'); });
                div.classList.add('active');
                renderShades(category);
                resultsPanel.classList.add('hidden');
                currentColorHex  = null;
                currentColorName = null;
                setHairImage(category.id);
                applyThemeColor(category.colorHex);
                syncHints();
            });
            categoriesContainer.appendChild(div);
        });
    }

    function renderShades(category) {
        shadeHeader.classList.remove('hidden');
        shadesContainer.classList.remove('hidden');
        currentCategoryLabel.textContent = category.name;
        currentCategoryLabel.style.backgroundColor = category.colorHex;
        shadesContainer.innerHTML = '';
        var shades = window.hairColorData.shades[category.id] || [];
        shades.forEach(function(shade) {
            var div = document.createElement('div');
            div.className = 'color-item shade-item';
            div.setAttribute('data-id', shade.id);
            div.innerHTML = '<div class="color-swatch" style="background-color:' + shade.colorHex + '"></div><span>' + shade.name + '</span>';
            div.addEventListener('click', function() {
                document.querySelectorAll('#shades-container .color-item').forEach(function(el) { el.classList.remove('active'); });
                div.classList.add('active');
                currentColorHex  = shade.colorHex;
                currentColorName = shade.name;
                applyThemeColor(shade.colorHex);
                renderResults(category.id, shade.id);
                syncHints();
                if (currentPhotoBase64) generateAILook();
            });
            shadesContainer.appendChild(div);
        });
    }

    function renderResults(categoryId, shadeId) {
        resultsPanel.classList.remove('hidden');

        var products = (window.hairColorData.products[shadeId] || []);
        productsTab.innerHTML = products.length ? '<div class="products-grid"></div>' : '<p>No products found.</p>';
        if (products.length) {
            var grid = productsTab.querySelector('.products-grid');
            products.forEach(function(prod) {
                var card = document.createElement('a');
                card.className = 'product-card';
                card.href = prod.link; card.target = '_blank'; card.rel = 'noopener noreferrer';
                card.innerHTML = '<img src="' + prod.img + '" alt="' + prod.name + '" class="product-image" onerror="this.src=\'https://placehold.co/150x150?text=No+Image\'">' +
                    '<span class="product-brand">' + prod.brand + '</span>' +
                    '<span class="product-name">'  + prod.name  + '</span>' +
                    '<div class="product-buy">Buy</div>';
                grid.appendChild(card);
            });
        }

        var tutorials = (window.hairColorData.tutorials[categoryId] || []);
        tutorialsTab.innerHTML = tutorials.length ? '<div class="tutorials-grid"></div>' : '<p>No videos found.</p>';
        if (tutorials.length) {
            var grid2 = tutorialsTab.querySelector('.tutorials-grid');
            tutorials.forEach(function(tut) {
                var card = document.createElement('div');
                card.className = 'tutorial-card';
                card.innerHTML = '<iframe class="tutorial-video" src="https://www.youtube.com/embed/' + tut.videoId + '" title="' + tut.title + '" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>' +
                    '<div class="tutorial-info"><h3 class="tutorial-title">' + tut.title + '</h3></div>';
                grid2.appendChild(card);
            });
        }
    }

    // ── Init ──────────────────────────────────────────────────────────────────
    populateLandingPage();
    renderCategories();

});
