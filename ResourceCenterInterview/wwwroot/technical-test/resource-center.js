(function ($) {
    "use strict";

    var state = {
        resources: Array.isArray(window.resourceCenterData) ? window.resourceCenterData : [],
        searchText: "",
        category: "all"
    };

    var selectors = {
        search: "#js-resource-search",
        category: "#js-resource-category",
        clear: "#js-resource-clear",
        grid: "#js-resource-grid",
        empty: "#js-resource-empty",
        total: "#js-total-count",
        modal: "#js-resource-modal",
        modalTitle: "#js-modal-title",
        modalSummary: "#js-modal-summary",
        modalLink: "#js-modal-link"
    };

    var STORAGE_KEY = "tt-resource-center-filters";
    var lastFocusedElement = null;

    function persistFilters() {
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
                searchText: state.searchText,
                category: state.category
            }));
        } catch (e) {
            // sessionStorage no disponible (modo privado, etc.): no bloquea la app.
        }
    }

    function restoreFilters() {
        try {
            var raw = sessionStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return;
            }

            var saved = JSON.parse(raw);
            state.searchText = saved.searchText || "";
            state.category = saved.category || "all";

            $(selectors.search).val(state.searchText);
            $(selectors.category).val(state.category);
        } catch (e) {
            // Datos corruptos o no disponibles: se mantiene el estado por defecto.
        }
    }

    function normalize(value) {
        return (value || "").toString().trim().toLowerCase();
    }

    function escapeHtml(text) {
        // item.id llega como number desde el JSON: se fuerza a string antes de escapar.
        return (text === null || text === undefined ? "" : String(text))
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function filteredResources() {
        var text = normalize(state.searchText);
        var category = normalize(state.category);

        return state.resources.filter(function (item) {
            var matchesCategory = category === "all" || normalize(item.category) === category;
            var matchesText = text === "" ||
                normalize(item.title).indexOf(text) !== -1 ||
                normalize(item.summary).indexOf(text) !== -1;

            return matchesCategory && matchesText;
        });
    }

    function cardHtml(item) {
        var title = escapeHtml(item.title || "Sin titulo");
        var summary = escapeHtml(item.summary || "Sin resumen");
        var category = escapeHtml(item.category || "Sin categoria");
        var id = escapeHtml(item.id || "");

        return [
            '<article class="tt-card" data-id="', id, '">',
            '<p class="tt-card__category">', category, '</p>',
            '<h3 class="tt-card__title">', title, '</h3>',
            '<p class="tt-card__summary">', summary, '</p>',
            '<button type="button" class="tt-card__open js-open-resource" data-id="', id, '" aria-label="Ver detalle de ', title, '">Ver detalle</button>',
            '</article>'
        ].join("");
    }

    function render() {
        var data = filteredResources();
        var html = data.map(cardHtml).join("");

        $(selectors.grid).html(html);
        // Cuenta los resultados ya filtrados, no el total, o el contador queda desincronizado del filtro activo.
        $(selectors.total).text(data.length);
        $(selectors.empty).prop("hidden", data.length > 0);
    }

    function openModalById(id, trigger) {
        var found = state.resources.find(function (item) {
            return String(item.id) === String(id);
        });

        if (!found) {
            return;
        }

        // Recuerda qué boton abrio el modal para devolverle el foco al cerrar (accesibilidad de teclado).
        lastFocusedElement = trigger || null;

        $(selectors.modalTitle).text(found.title || "Sin titulo");
        $(selectors.modalSummary).text(found.summary || "Sin resumen");
        $(selectors.modalLink).attr("href", found.url || "#");

        $(selectors.modal).prop("hidden", false).attr("aria-hidden", "false");
        $(selectors.modal).find(".tt-modal__close").trigger("focus");
    }

    function closeModal() {
        if ($(selectors.modal).prop("hidden")) {
            return;
        }

        $(selectors.modal).prop("hidden", true).attr("aria-hidden", "true");

        if (lastFocusedElement) {
            $(lastFocusedElement).trigger("focus");
            lastFocusedElement = null;
        }
    }

    function wireEvents() {
        $(selectors.search).on("input", function () {
            state.searchText = $(this).val();
            persistFilters();
            render();
        });

        $(selectors.category).on("change", function () {
            state.category = $(this).val();
            persistFilters();
            render();
        });

        $(selectors.clear).on("click", function () {
            state.searchText = "";
            state.category = "all";

            // El estado no actualiza los inputs por si solo: hay que resetear tambien el DOM.
            $(selectors.search).val("");
            $(selectors.category).val("all");

            persistFilters();
            render();
        });

        $(document).on("click", ".js-open-resource", function () {
            openModalById($(this).data("id"), this);
        });

        $(document).on("click", ".js-close-modal", closeModal);

        $(document).on("keydown", function (event) {
            if (event.key === "Escape") {
                closeModal();
            }
        });
    }

    function init() {
        restoreFilters();
        wireEvents();
        render();
    }

    init();
})(jQuery);