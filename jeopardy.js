// Jeopardy Game - Enhanced Version

// Game configuration
const NUM_CATEGORIES = 6;
const NUM_QUESTIONS_PER_CAT = 5;
const POINT_VALUES = [200, 400, 600, 800, 1000];

// Game state
let score = 0;
let questionsAnswered = 0;
let totalQuestions = 0;
let gameCategories = [];

/** Get NUM_CATEGORIES random category from API.
 * Returns array of category ids
 */
async function getCategoryIds() {
    try {
        const response = await axios.get(`https://rithm-jeopardy.herokuapp.com/api/categories?count=100`);
        const allCategories = response.data;
        // Shuffle and take first NUM_CATEGORIES
        const shuffled = _.shuffle(allCategories);
        return shuffled.slice(0, NUM_CATEGORIES).map(cat => cat.id);
    } catch (error) {
        console.error("Error fetching category IDs:", error);
        showError("Failed to load categories. Please try again.");
        return [];
    }
}

/** Fetch category data by ID */
async function getCategory(catId) {
    try {
        const response = await axios.get(`https://rithm-jeopardy.herokuapp.com/api/category?id=${catId}`);
        
        // Filter clues that have both question and answer
        const validClues = response.data.clues.filter(clue => 
            clue.question && clue.answer && 
            clue.question.trim() !== "" && 
            clue.answer.trim() !== ""
        );
        
        return {
            title: response.data.title,
            clues: validClues.slice(0, NUM_QUESTIONS_PER_CAT).map((clue, index) => ({
                question: clue.question,
                answer: clue.answer,
                value: POINT_VALUES[index] || 200,
                showing: null,
            })),
        };
    } catch (error) {
        console.error(`Error fetching category ${catId}:`, error);
        return null;
    }
}

/** Fill the game table */
async function fillTable() {
    const table = document.getElementById("game-table");
    const thead = table.querySelector("thead");
    const tbody = table.querySelector("tbody");

    thead.innerHTML = "";
    tbody.innerHTML = "";

    const categoryIds = await getCategoryIds();
    
    if (categoryIds.length === 0) {
        showError("Unable to load game. Please check your connection and try again.");
        return;
    }
    
    const categoriesData = await Promise.all(categoryIds.map(getCategory));
    gameCategories = categoriesData.filter(cat => cat !== null);

    if (gameCategories.length === 0) {
        showError("Unable to load game data. Please try again.");
        return;
    }

    // Create header row with categories
    const headerRow = document.createElement("tr");
    gameCategories.forEach(category => {
        const th = document.createElement("th");
        th.textContent = category.title.toUpperCase();
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);

    // Create rows for questions
    totalQuestions = NUM_QUESTIONS_PER_CAT * gameCategories.length;
    
    for (let i = 0; i < NUM_QUESTIONS_PER_CAT; i++) {
        const row = document.createElement("tr");
        gameCategories.forEach(category => {
            const td = document.createElement("td");
            const clue = category.clues[i];
            
            if (clue) {
                td.textContent = `$${clue.value}`;
                td.dataset.clue = JSON.stringify(clue);
                td.dataset.categoryIndex = gameCategories.indexOf(category);
                td.dataset.clueIndex = i;
                td.addEventListener("click", handleClick);
            } else {
                td.textContent = "N/A";
                td.style.opacity = "0.3";
                td.style.cursor = "not-allowed";
            }
            
            row.appendChild(td);
        });
        tbody.appendChild(row);
    }
}

/** Handle clicking on a clue: show the question or answer.
 * - if currently null, show question & set .showing to "question"
 * - if currently "question", show answer & set .showing to "answer" and add points
 * - if currently "answer", ignore click
 */
function handleClick(evt) {
    const td = evt.target;
    const clue = JSON.parse(td.dataset.clue);

    if (clue.showing === null) {
        // Show question
        clue.showing = "question";
        td.textContent = clue.question;
        td.classList.add("showing-question");
        td.dataset.clue = JSON.stringify(clue);
    } else if (clue.showing === "question") {
        // Show answer and add points
        clue.showing = "answer";
        td.textContent = clue.answer;
        td.classList.remove("showing-question");
        td.classList.add("showing-answer");
        td.dataset.clue = JSON.stringify(clue);
        
        // Add points to score
        updateScore(clue.value);
        questionsAnswered++;
        
        // Check if game is over
        if (questionsAnswered === totalQuestions) {
            setTimeout(showGameOver, 1000);
        }
    }
    // If showing === "answer", do nothing (ignore click)
}

/** Update the score display */
function updateScore(points) {
    score += points;
    const scoreElement = document.getElementById("score");
    scoreElement.textContent = score;
    
    // Add animation effect
    scoreElement.parentElement.style.transform = "scale(1.1)";
    setTimeout(() => {
        scoreElement.parentElement.style.transform = "scale(1)";
    }, 200);
}

/** Show loading view */
function showLoadingView() {
    const loadingView = document.getElementById("loading-view");
    const board = document.getElementById("jeopardy-board");
    
    loadingView.classList.add("active");
    board.style.display = "none";
}

/** Hide loading view */
function hideLoadingView() {
    const loadingView = document.getElementById("loading-view");
    const board = document.getElementById("jeopardy-board");
    
    loadingView.classList.remove("active");
    board.style.display = "block";
}

/** Show error message */
function showError(message) {
    hideLoadingView();
    alert(message);
}

/** Show game over modal */
function showGameOver() {
    const modal = document.getElementById("modal");
    const finalScoreElement = document.getElementById("final-score");
    
    finalScoreElement.textContent = score;
    modal.classList.add("active");
}

/** Hide game over modal */
function hideGameOver() {
    const modal = document.getElementById("modal");
    modal.classList.remove("active");
}

/** Reset game state */
function resetGame() {
    score = 0;
    questionsAnswered = 0;
    totalQuestions = 0;
    gameCategories = [];
    
    document.getElementById("score").textContent = "0";
    hideGameOver();
}

/** Setup and start the game */
async function setupAndStart() {
    resetGame();
    showLoadingView();
    
    try {
        await fillTable();
        hideLoadingView();
    } catch (error) {
        console.error("Error setting up game:", error);
        showError("Failed to start game. Please try again.");
        hideLoadingView();
    }
}

/** Initialize the game on load */
document.addEventListener("DOMContentLoaded", () => {
    const startButton = document.getElementById("start-button");
    const resetButton = document.getElementById("reset-button");
    
    startButton.addEventListener("click", setupAndStart);
    resetButton.addEventListener("click", setupAndStart);
    
    // Auto-start the game on load
    setupAndStart();
});