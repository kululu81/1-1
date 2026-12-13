
/* =================================
   My Movie Archive
   JSON 기반 공개 영화 아카이브
================================= */

document.addEventListener("DOMContentLoaded", async () => {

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

    let movies = [];
    let reviews = {};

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

        // 안내 문구
        caption.appendChild(
            createElement(
                "span",
                "movie-card-hint",
                "포스터를 눌러 기록 보기"
            )
        );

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

        libraryCard.appendChild(
            createElement(
                "p",
                "library-card-title",
                movie.title
            )
        );

        const review = reviews[movie.id] || {};

        // 감상 예정작
        if (movie.status === "upcoming") {

            libraryCard.appendChild(
                createElement(
                    "p",
                    "library-card-note",
                    "앞으로 만날 영화"
                )
            );

            libraryCard.appendChild(
                createReviewText(
                    "기대평",
                    review.expectation
                )
            );
        }

        // 감상한 영화
        if (movie.status === "watched") {

            libraryCard.appendChild(
                createElement(
                    "p",
                    "library-card-note",
                    "영화가 남긴 기록"
                )
            );

            // 별점
            libraryCard.appendChild(
                createRatingDisplay(review.rating)
            );

            // 한줄평
            libraryCard.appendChild(
                createReviewText(
                    "한줄평",
                    review.shortReview
                )
            );

            // 인생영화에만 긴 감상평 추가
            if (movie.isLifeMovie === true) {

                libraryCard.appendChild(
                    createReviewText(
                        "나의 영화 이야기",
                        review.longReview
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
