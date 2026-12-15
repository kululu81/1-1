
/* =================================
   My Movie Archive
   JSON 기반 공개 영화 아카이브
================================= */

/* =================================
   Application State
================================= */

const STATE = {
    menuOpen: false,
    theme: localStorage.getItem("theme") || "light",
    movies: [],
    reviews: {},
    projectsStatus: "idle",
    contactFormValid: false
};

document.addEventListener("DOMContentLoaded", async () => {

        // 모바일 햄버거 메뉴
    const menuToggle = document.querySelector("#menu-toggle");
    const mainNav = document.querySelector("#main-nav");

    if (menuToggle && mainNav) {

        menuToggle.addEventListener("click", () => {

            STATE.menuOpen = !STATE.menuOpen;

            mainNav.classList.toggle("is-open", STATE.menuOpen);

            menuToggle.setAttribute(
                "aria-expanded",
                STATE.menuOpen
            );

            menuToggle.setAttribute(
                "aria-label",
                STATE.menuOpen ? "메뉴 닫기" : "메뉴 열기"
            );
        });

        // 메뉴 항목을 누르면 모바일 메뉴 닫기
        mainNav.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {

                STATE.menuOpen = false;

                mainNav.classList.remove("is-open");

                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.setAttribute("aria-label", "메뉴 열기");
            });
        });
    }

        // 다크 모드 전환
    const themeToggle = document.querySelector("#theme-toggle");
    const themeIcon = document.querySelector(".theme-icon");

    if (themeToggle && themeIcon) {

        // STATE에 저장된 테마 적용
        if (STATE.theme === "dark") {
            document.documentElement.setAttribute("data-theme", "dark");
            themeIcon.textContent = "☀";
            themeToggle.setAttribute("aria-pressed", "true");
        }

        themeToggle.addEventListener("click", () => {

            STATE.theme =
                STATE.theme === "dark" ? "light" : "dark";

            if (STATE.theme === "dark") {
                document.documentElement.setAttribute("data-theme", "dark");
                themeIcon.textContent = "☀";
                themeToggle.setAttribute("aria-pressed", "true");
            } else {
                document.documentElement.removeAttribute("data-theme");
                themeIcon.textContent = "☾";
                themeToggle.setAttribute("aria-pressed", "false");
            }

            localStorage.setItem("theme", STATE.theme);
        });
    }


    /* =================================
       1. 공통 요소 생성 함수
    ================================= */

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined && text !== null) {
            element.textContent = text;
        }

        return element;
    }


    /* =================================
       2. JSON 데이터 불러오기
    ================================= */

    let movies = STATE.movies;
    let reviews = STATE.reviews;

    const lifeGallery = document.getElementById("life-gallery");

    try {
        const [moviesResponse, reviewsResponse] = await Promise.all([
            fetch("data/movies.json"),
            fetch("data/movie-reviews.json")
        ]);

        if (!moviesResponse.ok) {
            throw new Error("영화 목록 파일을 불러오지 못했습니다.");
        }

        if (!reviewsResponse.ok) {
            throw new Error("감상평 파일을 불러오지 못했습니다.");
        }

        movies = await moviesResponse.json();
        reviews = await reviewsResponse.json();

        STATE.movies = movies;
        STATE.reviews = reviews;

        if (!Array.isArray(movies)) {
            throw new Error("영화 목록의 JSON 구조가 올바르지 않습니다.");
        }

        if (
            !reviews ||
            typeof reviews !== "object" ||
            Array.isArray(reviews)
        ) {
            throw new Error("감상평 JSON 구조가 올바르지 않습니다.");
        }

    } catch (error) {
        console.error("데이터 불러오기 오류:", error);

        if (lifeGallery) {
            lifeGallery.replaceChildren(
                createElement(
                    "p",
                    "archive-error",
                    "영화 데이터를 불러오지 못했습니다. Live Server와 JSON 파일을 확인해 주세요."
                )
            );
        }

        return;
    }


    /* =================================
       3. 별점 표시
    ================================= */

    function createRatingDisplay(
        rating,
        className = "public-rating"
    ) {
        const display = createElement("p", className);

        const score = Number(rating);

        if (!Number.isInteger(score) || score < 1 || score > 5) {
            display.textContent = "☆☆☆☆☆";
            display.classList.add("rating-empty");
            display.setAttribute("aria-label", "별점 미등록");

            return display;
        }

        display.textContent =
            "★".repeat(score) + "☆".repeat(5 - score);

        display.setAttribute("aria-label", `별점 ${score}점`);

        return display;
    }


    /* =================================
       4. 포스터 파일명 정리
    ================================= */

    function getPosterFileName(path) {
        if (!path) {
            return "";
        }

        let cleanPath = String(path)
            .split("?")[0]
            .split("#")[0]
            .replace(/\\/g, "/");

        cleanPath = cleanPath.split("/").pop();

        try {
            cleanPath = decodeURIComponent(cleanPath);
        } catch (error) {
            // 파일명 변환에 실패하면 원래 이름 사용
        }

        return cleanPath.toLowerCase();
    }


    /* =================================
       5. 영화 데이터 찾기
    ================================= */

    function findMovieByPoster(image) {
        const posterFileName = getPosterFileName(
            image.getAttribute("src")
        );

        if (!posterFileName) {
            return null;
        }

        return movies.find(movie => {
            return (
                getPosterFileName(movie.poster) === posterFileName
            );
        });
    }


    /* =================================
       6. 공개 감상평 생성
    ================================= */

    function createReviewText(title, text) {

        const section = createElement(
            "div",
            "public-review-item"
        );

        section.appendChild(
            createElement(
                "p",
                "public-review-title",
                title
            )
        );

        if (typeof text === "string" && text.trim()) {

            section.appendChild(
                createElement(
                    "p",
                    "public-review-text",
                    text
                )
            );

        } else {

            section.appendChild(
                createElement(
                    "p",
                    "public-review-empty",
                    "아직 기록이 없습니다."
                )
            );
        }

        return section;
    }


    /* =================================
       7. 영화 앞면 생성
    ================================= */

    function createCardFront(movie) {

        const front = createElement(
            "div",
            "movie-card-front"
        );

        const button = createElement(
            "button",
            "movie-flip-trigger"
        );

        button.type = "button";

        button.setAttribute("aria-expanded", "false");

        button.setAttribute(
            "aria-label",
            `${movie.title} 기록 보기`
        );

        const image = createElement("img");

        image.src = movie.poster;
        image.alt = `${movie.title} 영화 포스터`;
        image.loading = "lazy";

        image.addEventListener("error", () => {
            image.classList.add("poster-error");
            image.alt = `${movie.title} 포스터를 찾을 수 없습니다.`;
        });

        const caption = createElement(
            "div",
            "movie-card-caption"
        );

        // 영화 제목
        caption.appendChild(
            createElement(
                "span",
                "movie-card-title",
                movie.title
            )
        );

        const review = reviews[movie.id] || {};

        // 감상한 영화에만 별점 표시
        if (movie.status === "watched") {

            caption.appendChild(
                createRatingDisplay(
                    review.rating,
                    "poster-rating"
                )
            );
        }


        button.appendChild(image);
        button.appendChild(caption);

        front.appendChild(button);

        return {
            front,
            button
        };
    }


    
/* =================================
   8. 카드 뒷면 생성
================================= */

function createCardBack(movie) {

    const back = createElement(
        "div",
        "movie-card-back"
    );

    const libraryCard = createElement(
        "div",
        "library-card"
    );

    const top = createElement(
        "div",
        "library-card-top"
    );

    top.appendChild(
        createElement(
            "span",
            "library-card-label",
            movie.isLifeMovie === true
                ? "LIFE MOVIE"
                : movie.status === "upcoming"
                    ? "ALL-IN-ONE CINEMA"
                    : "MOVIE RECORD"
        )
    );

    top.appendChild(
        createElement(
            "span",
            "library-card-number",
            "NO. " + String(movie.id).toUpperCase()
        )
    );

    libraryCard.appendChild(top);

    const review = reviews[movie.id] || {};

    // 인생영화
    if (movie.isLifeMovie === true) {

        libraryCard.appendChild(
            createElement(
                "p",
                "library-card-title",
                movie.title
            )
        );

        libraryCard.appendChild(
            createElement(
                "p",
                "library-card-note",
                "영화가 남긴 기록"
            )
        );

        libraryCard.appendChild(
            createRatingDisplay(review.rating)
        );

        if (review.shortReview) {
            libraryCard.appendChild(
                createReviewText(
                    "한줄평",
                    review.shortReview
                )
            );
        }

        if (review.longReview) {
            libraryCard.appendChild(
                createReviewText(
                    "나의 영화 이야기",
                    review.longReview
                )
            );
        }
    }

    // 감상 완료 일반 영화
    else if (movie.status === "watched") {

        if (review.shortReview) {
            libraryCard.appendChild(
                createReviewText(
                    "한줄평",
                    review.shortReview
                )
            );
        }
    }

    // 감상 예정 영화
    else if (movie.status === "upcoming") {

        if (review.expectation) {
            libraryCard.appendChild(
                createReviewText(
                    "기대평",
                    review.expectation
                )
            );
        }
    }

    libraryCard.appendChild(
        createElement(
            "p",
            "library-card-footer",
            "MY MOVIE ARCHIVE"
        )
    );

    back.appendChild(libraryCard);

    return back;
}



    /* =================================
       9. 카드 뒤집기 연결
    ================================= */

    function connectFlip(card, button, back) {

        button.addEventListener("click", () => {

            card.classList.add("is-flipped");

            button.setAttribute(
                "aria-expanded",
                "true"
            );
        });

        back.addEventListener("click", (event) => {

            if (event.target.closest("a, button")) {
                return;
            }

            card.classList.remove("is-flipped");

            button.setAttribute(
                "aria-expanded",
                "false"
            );
        });
    }


    /* =================================
       10. 카드 내부 구성
    ================================= */

    function buildMovieCard(card, movie) {

        card.classList.add("movie-review-card");

        card.dataset.movieId = movie.id;

        const inner = createElement(
            "div",
            "movie-card-inner"
        );

        const {
            front,
            button
        } = createCardFront(movie);

        const back = createCardBack(movie);

        inner.appendChild(front);
        inner.appendChild(back);

        card.replaceChildren(inner);

        connectFlip(
            card,
            button,
            back
        );

        return card;
    }


    /* =================================
       11. 인생영화 표시
    ================================= */

    function renderLifeMovies() {

        if (!lifeGallery) {
            console.warn(
                "인생영화 HTML 영역을 찾을 수 없습니다."
            );

            return;
        }

        const lifeMovies = movies.filter(
            movie =>
                movie.status === "watched" &&
                movie.isLifeMovie === true
        );

        lifeGallery.replaceChildren();

        lifeMovies.forEach(movie => {

            const card = createElement(
                "figure",
                "movie-review-card"
            );

            buildMovieCard(card, movie);

            lifeGallery.appendChild(card);
        });

        if (lifeMovies.length === 0) {

            lifeGallery.appendChild(
                createElement(
                    "p",
                    "archive-empty",
                    "아직 인생영화가 등록되지 않았습니다."
                )
            );
        }

        console.log(
            "인생영화:",
            lifeMovies.length,
            "편"
        );
    }


    /* =================================
       12. 일반 영화 목록 표시
    ================================= */

    function renderStaticMovieCards() {

        const movieCards = document.querySelectorAll(
            ".community-movie-card"
        );

        let connectedCount = 0;
        let missingCount = 0;

        movieCards.forEach(card => {

            // 이미 연결된 카드는 건너뛰기
            if (card.dataset.movieConnected === "true") {
                return;
            }

            const image = card.querySelector("img");

            if (!image) {
                return;
            }

            // 포스터 파일명으로 JSON 영화 데이터 찾기
            const movie = findMovieByPoster(image);

            if (!movie) {
                missingCount++;

                console.warn(
                    "영화 데이터를 찾을 수 없습니다:",
                    image.getAttribute("src")
                );

                return;
            }

            // 기존 HTML 카드를 공통 카드 구조로 변환
            buildMovieCard(card, movie);

            card.dataset.movieConnected = "true";

            connectedCount++;
        });

        console.log(
            "일반 영화 카드 연결:",
            connectedCount,
            "편"
        );

        if (missingCount > 0) {
            console.warn(
                "JSON 데이터와 연결되지 않은 카드:",
                missingCount,
                "개"
            );
        }
    }


    /* =================================
       13. 전체 영화 목록 실행
    ================================= */

    renderLifeMovies();

    renderStaticMovieCards();


    /* =================================
       14. 실행 결과 확인
    ================================= */

    console.log("영화 아카이브 표시 완료");
    console.log("전체 영화:", movies.length);

    console.log(
        "감상한 영화:",
        movies.filter(movie => movie.status === "watched").length
    );

    console.log(
        "감상 예정 영화:",
        movies.filter(movie => movie.status === "upcoming").length
    );

    console.log(
        "인생영화:",
        movies.filter(movie => movie.isLifeMovie === true).length
    );

});


// =================================
// GitHub Projects API
// =================================

document.addEventListener("DOMContentLoaded", () => {

    const projectsGallery = document.querySelector("#projects-gallery");
    const projectsStatus = document.querySelector("#projects-status");
    const projectsRetry = document.querySelector("#projects-retry");

    if (!projectsGallery || !projectsStatus || !projectsRetry) {
        return;
    }

    const GITHUB_API_URL =
        "https://api.github.com/users/kululu81/repos?sort=updated&per_page=100";

    // HTML에 안전하게 표시하기 위한 처리
    const escapeHTML = (value) => {
        return String(value ?? "").replace(/[&<>"']/g, (char) => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[char];
        });
    };

    // GitHub 저장소 불러오기
    const loadProjects = async () => {

        STATE.projectsStatus = "loading";

        projectsStatus.textContent = "GitHub 프로젝트를 불러오는 중입니다.";
        projectsGallery.innerHTML = "";
        projectsRetry.hidden = true;

        try {

            const response = await fetch(GITHUB_API_URL);

            if (response.status === 403) {
                throw new Error(
                    "GitHub API 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요."
                );
            }

            if (!response.ok) {
                throw new Error(
                    `GitHub 정보를 불러오지 못했습니다. (오류 코드: ${response.status})`
                );
            }

            const repositories = await response.json();

            if (!Array.isArray(repositories)) {
                throw new Error("GitHub 응답 형식이 올바르지 않습니다.");
            }

            const projects = repositories.filter((repo) => !repo.fork);

            if (projects.length === 0) {
    STATE.projectsStatus = "success";

    projectsStatus.textContent =
        "아직 표시할 공개 프로젝트가 없습니다.";

    return;
}

            projectsGallery.innerHTML = projects.map((repo) => {

                const name = escapeHTML(repo.name);
                const description = escapeHTML(
                    repo.description || "프로젝트 설명이 등록되지 않았습니다."
                );
                const language = escapeHTML(repo.language || "언어 정보 없음");
                const stars = escapeHTML(repo.stargazers_count);
                const url = escapeHTML(repo.html_url);

                return `
                    <article class="project-card">

                        <h3>${name}</h3>

                        <p>${description}</p>

                        <div class="project-card-meta">
                            <span>${language}</span>
                            <span>★ ${stars}</span>
                        </div>

                        <a
                            href="${url}"
                            class="project-card-link"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            VIEW PROJECT →
                        </a>

                    </article>
                `;
            }).join("");
            STATE.projectsStatus = "success";
            projectsStatus.textContent =
                `총 ${projects.length}개의 프로젝트를 불러왔습니다.`;

        } catch (error) {
            STATE.projectsStatus = "error";
            console.error("GitHub API 오류:", error);

            projectsStatus.textContent =
                error.message || "프로젝트를 불러오는 중 문제가 발생했습니다.";

            projectsRetry.hidden = false;
        }
    };

    // 재시도 버튼
    projectsRetry.addEventListener("click", loadProjects);

    // 첫 화면에서 자동 실행
    loadProjects();

});



/* =================================
   Contact Form Validation
================================= */

document.addEventListener("DOMContentLoaded", () => {

    const contactForm = document.querySelector("#contact-form");

    if (!contactForm) return;

    const nameInput = document.querySelector("#contact-name");
    const emailInput = document.querySelector("#contact-email");
    const messageInput = document.querySelector("#contact-message");

    const nameError = document.querySelector("#name-error");
    const emailError = document.querySelector("#email-error");
    const messageError = document.querySelector("#message-error");
    const formSuccess = document.querySelector("#form-success");

    const validateEmail = (email) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    };

    // 입력값 실시간 검증
const validateContactField = (input, errorElement, type) => {
    const value = input.value.trim();

    if (value === "") {
        errorElement.textContent =
            type === "name" ? "이름을 입력해 주세요."
            : type === "email" ? "이메일을 입력해 주세요."
            : "메시지를 입력해 주세요.";

        return false;
    }

    if (type === "email" && !validateEmail(value)) {
        errorElement.textContent =
            "올바른 이메일 형식으로 입력해 주세요.";

        return false;
    }

    errorElement.textContent = "";
    return true;
};

// 이름 입력 검사
nameInput.addEventListener("input", () => {
    validateContactField(nameInput, nameError, "name");
    formSuccess.textContent = "";
});

nameInput.addEventListener("blur", () => {
    validateContactField(nameInput, nameError, "name");
});

// 이메일 입력 검사
emailInput.addEventListener("input", () => {
    validateContactField(emailInput, emailError, "email");
    formSuccess.textContent = "";
});

emailInput.addEventListener("blur", () => {
    validateContactField(emailInput, emailError, "email");
});

// 메시지 입력 검사
messageInput.addEventListener("input", () => {
    validateContactField(messageInput, messageError, "message");
    formSuccess.textContent = "";
});

messageInput.addEventListener("blur", () => {
    validateContactField(messageInput, messageError, "message");
});

    // 제출 시 입력값 검증
    contactForm.addEventListener("submit", (event) => {

        event.preventDefault();

        nameError.textContent = "";
        emailError.textContent = "";
        messageError.textContent = "";
        formSuccess.textContent = "";

        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const message = messageInput.value.trim();

        let isValid = true;
        STATE.contactFormValid = false;

        if (name === "") {
            nameError.textContent = "이름을 입력해 주세요.";
            isValid = false;
        }

        if (email === "") {
            emailError.textContent = "이메일을 입력해 주세요.";
            isValid = false;
        } else if (!validateEmail(email)) {
            emailError.textContent = "올바른 이메일 형식으로 입력해 주세요.";
            isValid = false;
        }

        if (message === "") {
            messageError.textContent = "메시지를 입력해 주세요.";
            isValid = false;
        }

        STATE.contactFormValid = isValid;

if (STATE.contactFormValid) {
    formSuccess.textContent =
        "메시지가 정상적으로 접수되었습니다.";

    contactForm.reset();
}

    });

});



/* =================================
   Scroll Effects
================================= */

document.addEventListener("DOMContentLoaded", () => {

    const header = document.querySelector("header");
    const scrollTopButton = document.querySelector("#scroll-top");

    // 스크롤 위치에 따른 화면 변화
    const handleScroll = () => {

        const scrollPosition = window.scrollY;

        // 60px 이상 내려가면 헤더 그림자 표시
        if (header) {
            header.classList.toggle(
                "is-scrolled",
                scrollPosition > 60
            );
        }

        // 300px 이상 내려가면 위로 가기 버튼 표시
        if (scrollTopButton) {
            scrollTopButton.classList.toggle(
                "is-visible",
                scrollPosition > 300
            );
        }
    };

    window.addEventListener("scroll", handleScroll);

    // 위로 가기 버튼 클릭
    if (scrollTopButton) {
        scrollTopButton.addEventListener("click", () => {
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        });
    }

    // 페이지가 처음 열릴 때 현재 스크롤 위치 확인
    handleScroll();

});


/* =================================
   Section Reveal Observer
================================= */

document.addEventListener("DOMContentLoaded", () => {

    const sections = document.querySelectorAll("main section");

    // 브라우저가 IntersectionObserver를 지원하는지 확인
    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver((entries, observer) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("is-visible");

                    // 한 번 나타난 섹션은 다시 관찰하지 않음
                    observer.unobserve(entry.target);
                }

            });

        }, {
            threshold: 0.2
        });

        sections.forEach(section => {
            section.classList.add("reveal-section");
            observer.observe(section);
        });

    } else {

        // 지원하지 않는 브라우저에서는 모든 섹션 표시
        sections.forEach(section => {
            section.classList.add("is-visible");
        });

    }

});

