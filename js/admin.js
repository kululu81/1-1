
document.addEventListener("DOMContentLoaded", async () => {

    /* =================================
       1. HTML 요소 연결
    ================================= */

    const movieSelect = document.getElementById("movie-id");

    const ratingInput = document.getElementById("rating");
    const shortReviewInput = document.getElementById("short-review");
    const longReviewInput = document.getElementById("long-review");
    const expectationInput = document.getElementById("expectation");

    const watchedFields = document.getElementById("watched-fields");
    const longReviewField = document.getElementById("long-review-field");
    const expectationField = document.getElementById("expectation-field");

    const reviewForm = document.getElementById("review-form");

    const movieForm = document.getElementById("movie-form");
    const movieIdInput = document.getElementById("edit-movie-id");
    const movieTitleInput = document.getElementById("movie-title");
    const moviePosterInput = document.getElementById("movie-poster");
    const movieStatusInput = document.getElementById("movie-status");
    const lifeMovieInput = document.getElementById("is-life-movie");

    const deleteMovieButton = document.getElementById("delete-movie");
    const resetMovieButton = document.getElementById("reset-movie-form");

    const downloadMoviesButton = document.getElementById("download-movies");
    const downloadReviewsButton = document.getElementById("download-reviews");

    const message = document.getElementById("admin-message");


    /* =================================
       2. 데이터 변수
    ================================= */

    let movies = [];
    let reviews = {};

    let dataLoaded = false;
    let editingMovieId = null;


    /* =================================
       3. 공통 메시지
    ================================= */

    function showMessage(text, isError = false) {

        message.textContent = text;

        message.style.color = isError
            ? "#a33b32"
            : "#80664f";
    }


    /* =================================
       4. JSON 파일 불러오기
    ================================= */

    try {

        const [moviesResponse, reviewsResponse] = await Promise.all([

            fetch("data/movies.json", {
                cache: "no-store"
            }),

            fetch("data/movie-reviews.json", {
                cache: "no-store"
            })

        ]);

        if (!moviesResponse.ok || !reviewsResponse.ok) {
            throw new Error("JSON 파일을 불러오지 못했습니다.");
        }

        const loadedMovies = await moviesResponse.json();
        const loadedReviews = await reviewsResponse.json();

        if (!Array.isArray(loadedMovies)) {
            throw new Error("영화 목록의 JSON 구조가 올바르지 않습니다.");
        }

        if (
            loadedReviews === null ||
            typeof loadedReviews !== "object" ||
            Array.isArray(loadedReviews)
        ) {
            throw new Error("감상평 JSON 구조가 올바르지 않습니다.");
        }

        movies = loadedMovies;
        reviews = loadedReviews;

        validateMovieData();

        dataLoaded = true;

        showMessage(
            `데이터를 불러왔습니다. 영화 ${movies.length}편`
        );

    } catch (error) {

        console.error("데이터 로딩 오류:", error);

        showMessage(
            "데이터를 불러오지 못했습니다. JSON 파일을 확인해 주세요.",
            true
        );

        reviewForm.querySelector("button[type='submit']").disabled = true;
        movieForm.querySelector("button[type='submit']").disabled = true;

        deleteMovieButton.disabled = true;
        downloadMoviesButton.disabled = true;
        downloadReviewsButton.disabled = true;

        return;
    }


    /* =================================
       5. 영화 데이터 검사
    ================================= */

    function validateMovieData() {

        const ids = new Set();

        movies.forEach(movie => {

            if (
                !movie.id ||
                !movie.title ||
                !movie.poster
            ) {
                throw new Error("영화 정보에 필수 항목이 없습니다.");
            }

            if (ids.has(movie.id)) {
                throw new Error(`중복된 영화 ID: ${movie.id}`);
            }

            if (
                movie.status !== "watched" &&
                movie.status !== "upcoming"
            ) {
                throw new Error(
                    `잘못된 영화 상태: ${movie.title}`
                );
            }

            ids.add(movie.id);
        });

    }


    /* =================================
       6. 감상 기록 기본 구조
    ================================= */

    function createEmptyReview() {

        return {
            rating: null,
            shortReview: "",
            longReview: "",
            expectation: ""
        };

    }


    /* =================================
       7. 영화 선택 목록 만들기
    ================================= */

    function renderMovieOptions() {

        const selectedId = movieSelect.value;

        movieSelect.replaceChildren();

        const defaultOption = document.createElement("option");

        defaultOption.value = "";
        defaultOption.textContent = "영화를 선택하세요";

        movieSelect.appendChild(defaultOption);

        movies.forEach(movie => {

            const option = document.createElement("option");

            option.value = movie.id;

            const statusText = movie.status === "watched"
                ? "감상 완료"
                : "감상 예정";

            option.textContent =
                `${movie.title} (${statusText})`;

            movieSelect.appendChild(option);
        });

        if (movies.some(movie => movie.id === selectedId)) {
            movieSelect.value = selectedId;
        }

    }


    /* =================================
       8. 영화 기록 입력창 전환
    ================================= */

    function updateReviewForm() {

        const movie = movies.find(
            item => item.id === movieSelect.value
        );

        if (!movie) {

            watchedFields.hidden = false;
            expectationField.hidden = true;
            longReviewField.hidden = true;

            ratingInput.required = true;

            shortReviewInput.value = "";
            longReviewInput.value = "";
            expectationInput.value = "";
            ratingInput.value = "";

            return;
        }

        const isWatched = movie.status === "watched";
        const isLifeMovie = movie.isLifeMovie === true;

        watchedFields.hidden = !isWatched;
        expectationField.hidden = isWatched;
        longReviewField.hidden = !(
            isWatched && isLifeMovie
        );

        ratingInput.required = isWatched;

        const savedData = {
            ...createEmptyReview(),
            ...(reviews[movie.id] || {})
        };

        ratingInput.value =
            savedData.rating === null
                ? ""
                : String(savedData.rating);

        shortReviewInput.value = savedData.shortReview;
        longReviewInput.value = savedData.longReview;
        expectationInput.value = savedData.expectation;

        showMessage(
            `${movie.title} 기록을 불러왔습니다.`
        );

    }


    movieSelect.addEventListener(
        "change",
        updateReviewForm
    );


    /* =================================
       9. 감상 기록 저장
    ================================= */

    reviewForm.addEventListener("submit", event => {

        event.preventDefault();

        const movie = movies.find(
            item => item.id === movieSelect.value
        );

        if (!movie) {
            showMessage("영화를 선택해 주세요.", true);
            return;
        }

        const existingData = {
            ...createEmptyReview(),
            ...(reviews[movie.id] || {})
        };

        if (movie.status === "watched") {

            const rating = Number(ratingInput.value);
            const shortReview = shortReviewInput.value.trim();
            const longReview = longReviewInput.value.trim();

            if (
                !Number.isInteger(rating) ||
                rating < 1 ||
                rating > 5
            ) {
                showMessage("별점을 선택해 주세요.", true);
                ratingInput.focus();
                return;
            }

            reviews[movie.id] = {
                ...existingData,
                rating,
                shortReview,
                longReview: movie.isLifeMovie
                    ? longReview
                    : existingData.longReview,
                expectation: existingData.expectation
            };

        } else {

            const expectation = expectationInput.value.trim();

            if (!expectation) {
                showMessage("기대평을 입력해 주세요.", true);
                expectationInput.focus();
                return;
            }

            reviews[movie.id] = {
                ...existingData,
                expectation
            };

        }

        showMessage(
            `${movie.title} 기록을 저장했습니다. JSON 파일을 다운로드해 주세요.`
        );

    });


    /* =================================
       10. 영화 정보 입력
    ================================= */

    function resetMovieForm() {

        movieForm.reset();

        editingMovieId = null;

        movieIdInput.disabled = false;

        document.getElementById("save-movie").textContent =
            "영화 추가하기";

        deleteMovieButton.disabled = true;

        renderMovieOptions();

    }


    function loadMovieForEdit(movie) {

        editingMovieId = movie.id;

        movieIdInput.value = movie.id;
        movieIdInput.disabled = true;

        movieTitleInput.value = movie.title;
        moviePosterInput.value = movie.poster;
        movieStatusInput.value = movie.status;

        lifeMovieInput.checked =
            movie.isLifeMovie === true;

        document.getElementById("save-movie").textContent =
            "영화 정보 수정하기";

        deleteMovieButton.disabled = false;

        showMessage(
            `${movie.title} 영화 정보를 수정할 수 있습니다.`
        );

    }


    /* =================================
       11. 영화 선택 시 정보 불러오기
    ================================= */

    movieSelect.addEventListener("change", () => {

        const movie = movies.find(
            item => item.id === movieSelect.value
        );

        if (movie) {
            loadMovieForEdit(movie);
        } else {
            resetMovieForm();
        }

    });


    /* =================================
       12. 영화 추가 및 수정
    ================================= */

    movieForm.addEventListener("submit", event => {

        event.preventDefault();

        const id = movieIdInput.value.trim();
        const title = movieTitleInput.value.trim();
        const poster = moviePosterInput.value.trim();
        const status = movieStatusInput.value;
        const isLifeMovie = lifeMovieInput.checked;

        if (!id || !title || !poster) {
            showMessage("모든 영화 정보를 입력해 주세요.", true);
            return;
        }

        if (!/^[a-z0-9-]+$/.test(id)) {
            showMessage(
                "영화 ID는 영문 소문자, 숫자, 하이픈만 사용할 수 있습니다.",
                true
            );
            movieIdInput.focus();
            return;
        }

        if (
            status === "upcoming" &&
            isLifeMovie
        ) {
            showMessage(
                "감상 예정 영화는 인생영화로 지정할 수 없습니다.",
                true
            );
            return;
        }

        const lifeMovieCount = movies.filter(
            movie =>
                movie.isLifeMovie === true &&
                movie.id !== editingMovieId
        ).length;

        if (isLifeMovie && lifeMovieCount >= 3) {
            showMessage(
                "인생영화는 현재 최대 3편으로 관리하고 있어요.",
                true
            );
            return;
        }

        if (!editingMovieId) {

            const duplicate = movies.some(
                movie => movie.id === id
            );

            if (duplicate) {
                showMessage("이미 사용 중인 영화 ID입니다.", true);
                return;
            }

            const newMovie = {
                id,
                title,
                poster,
                status,
                isLifeMovie
            };

            movies.push(newMovie);

            reviews[id] = createEmptyReview();

            showMessage(
                `${title} 영화를 추가했습니다. 두 JSON 파일을 다운로드해 주세요.`
            );

        } else {

            const movie = movies.find(
                item => item.id === editingMovieId
            );

            if (!movie) {
                showMessage("수정할 영화를 찾을 수 없습니다.", true);
                return;
            }

            movie.title = title;
            movie.poster = poster;
            movie.status = status;
            movie.isLifeMovie = isLifeMovie;

            reviews[movie.id] ??= createEmptyReview();

            showMessage(
                `${title} 영화 정보를 수정했습니다.`
            );

        }

        renderMovieOptions();

        if (editingMovieId) {
            movieSelect.value = editingMovieId;
        } else {
            movieSelect.value = id;
        }

        updateReviewForm();

        loadMovieForEdit(
            movies.find(movie => movie.id === movieSelect.value)
        );

    });


    /* =================================
       13. 영화 삭제
    ================================= */

    deleteMovieButton.addEventListener("click", () => {

        if (!editingMovieId) {
            showMessage("삭제할 영화를 선택해 주세요.", true);
            return;
        }

        const movie = movies.find(
            item => item.id === editingMovieId
        );

        if (!movie) {
            showMessage("영화를 찾을 수 없습니다.", true);
            return;
        }

        const confirmed = confirm(
            `"${movie.title}" 영화를 삭제할까요?\n감상 기록도 함께 삭제됩니다.`
        );

        if (!confirmed) {
            return;
        }

        movies = movies.filter(
            item => item.id !== editingMovieId
        );

        delete reviews[editingMovieId];

        movieSelect.value = "";

        resetMovieForm();
        updateReviewForm();

        showMessage(
            `${movie.title} 영화와 감상 기록을 삭제했습니다.`
        );

    });


    /* =================================
       14. 영화 입력 초기화
    ================================= */

    resetMovieButton.addEventListener(
        "click",
        resetMovieForm
    );


    /* =================================
       15. JSON 파일 다운로드
    ================================= */

    function downloadJSON(data, fileName) {

        const jsonText = JSON.stringify(
            data,
            null,
            2
        );

        const blob = new Blob(
            [jsonText],
            {
                type: "application/json;charset=utf-8"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = fileName;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);

    }


    downloadMoviesButton.addEventListener("click", () => {

        if (!dataLoaded) {
            showMessage("데이터를 불러오지 못했습니다.", true);
            return;
        }

        downloadJSON(
            movies,
            "movies.json"
        );

        showMessage(
            "movies.json을 다운로드했습니다. data 폴더의 기존 파일을 교체해 주세요."
        );

    });


    downloadReviewsButton.addEventListener("click", () => {

        if (!dataLoaded) {
            showMessage("데이터를 불러오지 못했습니다.", true);
            return;
        }

        downloadJSON(
            reviews,
            "movie-reviews.json"
        );

        showMessage(
            "movie-reviews.json을 다운로드했습니다. data 폴더의 기존 파일을 교체해 주세요."
        );

    });


    /* =================================
       16. 초기 화면 실행
    ================================= */

    renderMovieOptions();

    resetMovieForm();

    updateReviewForm();

    deleteMovieButton.disabled = true;

    console.log(
        `관리자 페이지 준비 완료: 영화 ${movies.length}편`
    );

});
