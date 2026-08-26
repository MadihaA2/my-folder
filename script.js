/* Car website functionality. Works with common IDs/classes and fails safely
	 when an optional element is not present in the page. */
(() => {
	"use strict";

	const $ = (selector, root = document) => root.querySelector(selector);
	const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
	const cars = $$("[data-car]");
	const favorites = new Set(JSON.parse(localStorage.getItem("favoriteCars") || "[]"));

	const notify = (message, type = "info") => {
		let toast = $("#toast");
		if (!toast) {
			toast = document.createElement("div");
			toast.id = "toast";
			toast.setAttribute("role", "status");
			Object.assign(toast.style, { position: "fixed", right: "20px", bottom: "20px", zIndex: 9999 });
			document.body.appendChild(toast);
		}
		toast.textContent = message;
		toast.dataset.type = type;
		toast.classList.add("show");
		clearTimeout(toast.timer);
		toast.timer = setTimeout(() => toast.classList.remove("show"), 3000);
	};

	const carName = card => card.dataset.name || $("[data-car-name]", card)?.textContent.trim() || "this car";
	const saveFavorites = () => localStorage.setItem("favoriteCars", JSON.stringify([...favorites]));

	// Mobile navigation
	$("[data-menu-toggle], .menu-toggle, #menuToggle")?.addEventListener("click", e => {
		e.currentTarget.classList.toggle("active");
		$("[data-mobile-menu], .nav-links, #navLinks")?.classList.toggle("open");
	});

	// Smooth scrolling and active navigation links
	$$('a[href^="#"]').forEach(link => link.addEventListener("click", e => {
		const target = $(link.getAttribute("href"));
		if (target) { e.preventDefault(); target.scrollIntoView({ behavior: "smooth" }); }
	}));

	// Search, category, price and sort controls
	const search = $("[data-car-search], #carSearch, #searchCars");
	const category = $("[data-car-category], #carCategory, #categoryFilter");
	const price = $("[data-price-filter], #priceFilter");
	const sort = $("[data-car-sort], #carSort, #sortCars");
	const filterCars = () => {
		const query = (search?.value || "").toLowerCase().trim();
		const kind = (category?.value || "all").toLowerCase();
		const max = Number(price?.value || Infinity);
		cars.forEach(card => {
			const text = `${carName(card)} ${card.dataset.make || ""} ${card.dataset.model || ""}`.toLowerCase();
			const cardCategory = (card.dataset.category || "").toLowerCase();
			const cardPrice = Number(card.dataset.price || 0);
			card.hidden = !(text.includes(query) && (kind === "all" || cardCategory === kind) && (!price?.value || cardPrice <= max));
		});
		const visible = cars.filter(card => !card.hidden);
		$("[data-no-results], #noResults")?.classList.toggle("hidden", visible.length > 0);
	};
	[search, category, price].filter(Boolean).forEach(control => control.addEventListener("input", filterCars));
	sort?.addEventListener("change", () => {
		const grid = $("[data-car-grid], .car-grid, #carGrid");
		if (!grid) return;
		const sorted = [...cars].sort((a, b) => {
			if (sort.value === "price-asc") return (+a.dataset.price || 0) - (+b.dataset.price || 0);
			if (sort.value === "price-desc") return (+b.dataset.price || 0) - (+a.dataset.price || 0);
			return carName(a).localeCompare(carName(b));
		});
		sorted.forEach(card => grid.appendChild(card));
	});

	// Favorites
	cars.forEach(card => {
		const id = card.dataset.id || carName(card);
		const button = $("[data-favorite], .favorite-btn", card);
		if (!button) return;
		button.classList.toggle("active", favorites.has(id));
		button.setAttribute("aria-pressed", favorites.has(id));
		button.addEventListener("click", () => {
			favorites.has(id) ? favorites.delete(id) : favorites.add(id);
			button.classList.toggle("active", favorites.has(id));
			button.setAttribute("aria-pressed", favorites.has(id));
			saveFavorites();
			notify(favorites.has(id) ? "Added to favorites" : "Removed from favorites");
		});
	});

	// Details modal: buttons should use data-car-details on a card.
	const modal = $("[data-car-modal], #carModal");
	const closeModal = () => modal?.classList.remove("open");
	$$('[data-car-details], .details-btn, [data-action="details"]').forEach(button => button.addEventListener("click", () => {
		const card = button.closest("[data-car]");
		if (!modal || !card) return;
		$("[data-modal-title], .modal-title", modal) && ($("[data-modal-title], .modal-title", modal).textContent = carName(card));
		$("[data-modal-content], .modal-content", modal) && ($("[data-modal-content], .modal-content", modal).innerHTML = card.dataset.description || card.innerHTML);
		modal.classList.add("open");
	}));
	$$('[data-modal-close], .modal-close').forEach(button => button.addEventListener("click", closeModal));
	modal?.addEventListener("click", e => { if (e.target === modal) closeModal(); });
	document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

	// Contact/test-drive forms
	$$('form[data-car-form], form#contactForm, form#testDriveForm').forEach(form => form.addEventListener("submit", e => {
		e.preventDefault();
		if (!form.checkValidity()) { form.reportValidity(); return; }
		const submit = $("[type=submit]", form);
		if (submit) { submit.disabled = true; submit.textContent = "Sending…"; }
		setTimeout(() => {
			form.reset();
			if (submit) { submit.disabled = false; submit.textContent = "Submitted"; }
			notify("Thanks! We will contact you shortly.", "success");
		}, 700);
	}));

	// Optional dark-mode toggle
	const theme = $("[data-theme-toggle], #themeToggle");
	const storedTheme = localStorage.getItem("theme");
	if (storedTheme) document.documentElement.dataset.theme = storedTheme;
	theme?.addEventListener("click", () => {
		const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
		document.documentElement.dataset.theme = next;
		localStorage.setItem("theme", next);
	});
})();
