/**
 * PlayML - URL State Management
 * Serializes/Deserializes module configuration into URL hash for shareable links.
 */

window.URLState = (function () {
    /**
     * Serializes an object into a base64 encoded JSON string in the URL hash.
     * @param {string} moduleId 
     * @param {Object} state 
     */
    function saveState(moduleId, state) {
        const payload = {
            m: moduleId,
            s: state
        };
        const encoded = btoa(JSON.stringify(payload));
        window.history.replaceState(null, null, '#' + encoded);
    }

    /**
     * Deserializes the state from the URL hash.
     * @returns {Object|null} {moduleId, state}
     */
    function loadState() {
        const hash = window.location.hash.substring(1);
        if (!hash) return null;

        try {
            const decoded = JSON.parse(atob(hash));
            return {
                moduleId: decoded.m,
                state: decoded.s
            };
        } catch (e) {
            console.error("Failed to parse URL state:", e);
            return null;
        }
    }

    /**
     * Generates a full shareable URL string.
     */
    function getShareableLink() {
        return window.location.href;
    }

    return {
        saveState,
        loadState,
        getShareableLink
    };
})();
