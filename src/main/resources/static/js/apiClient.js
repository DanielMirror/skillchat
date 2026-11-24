const apiClient = (() => {
    const API_KEY_STORAGE_KEY = 'skillchat_gemini_api_key';

    /**
     * Obtiene la API Key desde el input del header en index.html
     * o desde sessionStorage como respaldo.
     */
    function getApiKey() {
        const input = document.getElementById('api-key-input');
        if (input && input.value.trim() !== '') {
            return input.value.trim();
        }
        return sessionStorage.getItem(API_KEY_STORAGE_KEY) || '';
    }

    function setApiKey(key) {
        const cleanKey = (key || '').trim();
        if (cleanKey) {
            sessionStorage.setItem(API_KEY_STORAGE_KEY, cleanKey);
        } else {
            sessionStorage.removeItem(API_KEY_STORAGE_KEY);
        }
    }

    async function request(endpoint, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        const apiKey = getApiKey();
        if (apiKey) {
            headers['X-Gemini-Api-Key'] = apiKey;
        }

        let response;
        try {
            response = await fetch(endpoint, {
                ...options,
                headers
            });
        } catch (networkError) {
            throw new Error('Error de conexión con el servidor. Verifica que Spring Boot esté encendido.');
        }

        if (response.status === 204) {
            return null;
        }

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            // Lee el campo "message" del DTO ErrorResponse generado por GlobalExceptionHandler
            const errorMessage = data?.message || data?.error || `Error HTTP ${response.status}`;
            const error = new Error(errorMessage);
            error.status = response.status;
            error.details = data;
            throw error;
        }

        return data;
    }

    return {
        getApiKey,
        setApiKey,
        get: (endpoint) => request(endpoint, { method: 'GET' }),
        post: (endpoint, body) => request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
        put: (endpoint, body) => request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
        delete: (endpoint) => request(endpoint, { method: 'DELETE' })
    };
})();