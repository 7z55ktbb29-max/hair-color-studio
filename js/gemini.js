// gemini.js — Hair color AI image generation via Gemini API

var DEFAULT_KEY = 'AIzaSyDB9Sz9qDVEg0_4NBptsWPmkdlMn1TXAPc';

function getApiKey() {
    var input = document.getElementById('api-key-input');
    return (input && input.value.trim()) ? input.value.trim() : DEFAULT_KEY;
}

async function generateHairColorImage(capturedImageBase64, colorName, colorHex) {
    var apiKey = getApiKey();

    var endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=' + apiKey;

    var prompt =
        'This is a photo of a person. Please recolor ONLY their hair to ' + colorName + ' (' + colorHex + '). ' +
        'Keep everything else — face, skin, clothes, background — exactly the same. ' +
        'Produce a photorealistic portrait. Output only the edited image.';

    var body = {
        contents: [{
            parts: [
                { text: prompt },
                { inlineData: { mimeType: 'image/jpeg', data: capturedImageBase64 } }
            ]
        }],
        generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
    };

    var response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        var err = await response.text();
        var parsed;
        try { parsed = JSON.parse(err); } catch(e) { parsed = null; }
        var msg = parsed && parsed.error && parsed.error.message ? parsed.error.message : err;
        throw new Error(msg);
    }

    var json = await response.json();
    var parts = (json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts) || [];

    // API returns camelCase: inlineData / mimeType
    var imagePart = parts.find(function(p) {
        return (p.inlineData && p.inlineData.mimeType && p.inlineData.mimeType.startsWith('image/')) ||
               (p.inline_data && p.inline_data.mime_type && p.inline_data.mime_type.startsWith('image/'));
    });

    if (!imagePart) {
        throw new Error('Gemini не вернул изображение. Ответ: ' + JSON.stringify(parts).slice(0, 200));
    }

    var data  = imagePart.inlineData  || imagePart.inline_data;
    var mime  = data.mimeType         || data.mime_type;
    var b64   = data.data;

    return 'data:' + mime + ';base64,' + b64;
}

window.GeminiHair = { generateHairColorImage: generateHairColorImage };
