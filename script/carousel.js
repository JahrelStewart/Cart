(function () {
    document.addEventListener("DOMContentLoaded", () => {
        const carousel = document.querySelector(".carousel");
        const track = carousel?.querySelector(".list-container");
        const slides = track ? Array.from(track.querySelectorAll(".list")) : [];
        const previous = carousel?.querySelector(".carousel-prev");
        const next = carousel?.querySelector(".carousel-next");
        const dots = carousel?.querySelector(".carousel-dots");

        if (!carousel || !track || !slides.length || !previous || !next || !dots) return;

        let currentIndex = 0;

        const dotButtons = slides.map((slide, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "carousel-dot";
            button.setAttribute("aria-label", `Show ${slide.querySelector(".texts")?.textContent || "aisle"}`);
            button.addEventListener("click", () => goToSlide(index));
            dots.appendChild(button);
            return button;
        });

        function goToSlide(index) {
            currentIndex = (index + slides.length) % slides.length;
            track.style.transform = `translateX(-${currentIndex * 100}%)`;

            slides.forEach((slide, slideIndex) => {
                const isCurrent = slideIndex === currentIndex;
                slide.classList.toggle("currentSlide", isCurrent);
                slide.setAttribute("aria-hidden", String(!isCurrent));
                slide.querySelector(".slide-link")?.setAttribute("tabindex", isCurrent ? "0" : "-1");
            });

            dotButtons.forEach((button, dotIndex) => {
                button.classList.toggle("is-active", dotIndex === currentIndex);
                button.setAttribute("aria-current", dotIndex === currentIndex ? "true" : "false");
            });
        }

        previous.addEventListener("click", () => goToSlide(currentIndex - 1));
        next.addEventListener("click", () => goToSlide(currentIndex + 1));

        carousel.addEventListener("keydown", (event) => {
            if (event.key === "ArrowLeft") {
                event.preventDefault();
                goToSlide(currentIndex - 1);
            }

            if (event.key === "ArrowRight") {
                event.preventDefault();
                goToSlide(currentIndex + 1);
            }
        });

        goToSlide(0);
    });
})();
