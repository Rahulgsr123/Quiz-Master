// Quiz application variables
let quizQuestions = [];
let currentQuestionIndex = 0;
let userAnswers = [];
let userScore = 0;
let quizTimer;
let timeRemaining = 15;

// DOM elements - cached for better performance
const welcomeScreen = document.getElementById('welcome-screen');
const quizScreen = document.getElementById('quiz-screen');
const resultsScreen = document.getElementById('results-screen');
const startButton = document.getElementById('start-btn');
const prevButton = document.getElementById('prev-btn');
const nextButton = document.getElementById('next-btn');
const restartButton = document.getElementById('restart-btn');
const currentQuestionElement = document.getElementById('current-question');
const totalQuestionsElement = document.getElementById('total-questions');
const questionTextElement = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const timerElement = document.getElementById('timer');
const finalScoreElement = document.getElementById('final-score');
const percentageElement = document.getElementById('percentage');
const resultsListElement = document.getElementById('results-list');
const feedbackElement = document.getElementById('feedback-message');

// Event listeners setup
document.addEventListener('DOMContentLoaded', function() {
    startButton.addEventListener('click', startQuiz);
    prevButton.addEventListener('click', showPreviousQuestion);
    nextButton.addEventListener('click', showNextQuestion);
    restartButton.addEventListener('click', restartQuiz);
});

// Start the quiz
function startQuiz() {
    const category = document.getElementById('category').value;
    const difficulty = document.getElementById('difficulty').value;
    const questionCount = document.getElementById('question-count').value;
    
    // Show loading state
    questionTextElement.textContent = "Loading questions...";
    optionsContainer.innerHTML = "<div>Preparing your quiz, please wait...</div>";
    
    // Try to fetch questions from API
    fetchQuizQuestions(category, difficulty, questionCount)
        .then(questions => {
            if (questions.length > 0) {
                quizQuestions = questions;
                initializeQuiz();
            } else {
                // If API fails, use fallback questions
                quizQuestions = getFallbackQuestions();
                initializeQuiz();
            }
        })
        .catch(error => {
            console.log("Error fetching questions:", error);
            // Use fallback questions if API fails
            quizQuestions = getFallbackQuestions();
            initializeQuiz();
        });
}

// Initialize quiz state
function initializeQuiz() {
    userAnswers = new Array(quizQuestions.length).fill(null);
    currentQuestionIndex = 0;
    userScore = 0;
    
    // Update UI
    totalQuestionsElement.textContent = quizQuestions.length;
    switchScreen(welcomeScreen, quizScreen);
    
    // Display first question
    displayQuestion();
}

// Switch between screens
function switchScreen(fromScreen, toScreen) {
    fromScreen.classList.remove('active');
    toScreen.classList.add('active');
}

// Display current question
function displayQuestion() {
    // Clear previous timer
    clearInterval(quizTimer);
    timeRemaining = 15;
    updateTimerDisplay();
    
    const currentQuestion = quizQuestions[currentQuestionIndex];
    
    // Update question counter
    currentQuestionElement.textContent = currentQuestionIndex + 1;
    
    // Set question text
    questionTextElement.textContent = currentQuestion.question;
    
    // Clear previous options
    optionsContainer.innerHTML = '';
    
    // Combine correct and incorrect answers, then shuffle
    const allAnswers = [...currentQuestion.incorrectAnswers, currentQuestion.correctAnswer];
    shuffleAnswers(allAnswers);
    
    // Create option elements
    allAnswers.forEach(answer => {
        const optionElement = document.createElement('div');
        optionElement.className = 'option';
        optionElement.textContent = answer;
        
        // Check if this answer was previously selected
        if (userAnswers[currentQuestionIndex] === answer) {
            optionElement.classList.add('selected');
        }
        
        optionElement.addEventListener('click', function() {
            selectAnswer(answer);
        });
        
        optionsContainer.appendChild(optionElement);
    });
    
    // Update navigation buttons
    prevButton.style.display = currentQuestionIndex === 0 ? 'none' : 'block';
    nextButton.textContent = currentQuestionIndex === quizQuestions.length - 1 ? 'Finish Quiz' : 'Next Question';
    
    // Start timer for this question
    startQuestionTimer();
}

// Shuffle answers randomly
function shuffleAnswers(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// Select an answer
function selectAnswer(answer) {
    userAnswers[currentQuestionIndex] = answer;
    
    // Update UI to show selected answer
    const allOptions = document.querySelectorAll('.option');
    allOptions.forEach(option => {
        option.classList.remove('selected');
        if (option.textContent === answer) {
            option.classList.add('selected');
        }
    });
}

// Start timer for current question
function startQuestionTimer() {
    quizTimer = setInterval(function() {
        timeRemaining--;
        updateTimerDisplay();
        
        if (timeRemaining <= 0) {
            clearInterval(quizTimer);
            // Auto-submit if time runs out
            if (userAnswers[currentQuestionIndex] === null) {
                userAnswers[currentQuestionIndex] = ''; // Mark as unanswered
            }
            
            // Auto-advance to next question or finish quiz
            if (currentQuestionIndex < quizQuestions.length - 1) {
                showNextQuestion();
            } else {
                finishQuiz();
            }
        }
    }, 1000);
}

// Update timer display with visual cues
function updateTimerDisplay() {
    timerElement.textContent = `${timeRemaining}s`;
    
    // Change timer color based on remaining time
    timerElement.classList.remove('warning', 'danger');
    if (timeRemaining <= 10) {
        timerElement.classList.add('warning');
    }
    if (timeRemaining <= 5) {
        timerElement.classList.add('danger');
    }
}

// Show previous question
function showPreviousQuestion() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        displayQuestion();
    }
}

// Show next question or finish quiz
function showNextQuestion() {
    // If no answer selected, mark as unanswered
    if (userAnswers[currentQuestionIndex] === null) {
        userAnswers[currentQuestionIndex] = '';
    }
    
    if (currentQuestionIndex < quizQuestions.length - 1) {
        currentQuestionIndex++;
        displayQuestion();
    } else {
        finishQuiz();
    }
}

// Finish the quiz and show results
function finishQuiz() {
    clearInterval(quizTimer);
    
    // Calculate score
    userScore = 0;
    quizQuestions.forEach((question, index) => {
        if (userAnswers[index] === question.correctAnswer) {
            userScore++;
        }
    });
    
    // Update results screen
    displayResults();
    
    // Switch to results screen
    switchScreen(quizScreen, resultsScreen);
}

// Display quiz results
function displayResults() {
    // Update score display
    finalScoreElement.textContent = `${userScore}/${quizQuestions.length}`;
    const percentage = Math.round((userScore / quizQuestions.length) * 100);
    percentageElement.textContent = `${percentage}%`;
    
    // Generate results breakdown
    resultsListElement.innerHTML = '';
    quizQuestions.forEach((question, index) => {
        const resultItem = document.createElement('div');
        resultItem.className = 'result-item';
        
        const isCorrect = userAnswers[index] === question.correctAnswer;
        const isAnswered = userAnswers[index] !== '';
        
        resultItem.innerHTML = `
            <span>Question ${index + 1}</span>
            <span>${isCorrect ? '✓ Correct' : isAnswered ? '✗ Incorrect' : '⏱ Unanswered'}</span>
        `;
        
        resultsListElement.appendChild(resultItem);
    });
    
    // Provide feedback based on score
    let feedbackText = '';
    let feedbackClass = '';
    
    if (percentage >= 80) {
        feedbackText = "Outstanding! You really know your stuff!";
        feedbackClass = "good";
    } else if (percentage >= 60) {
        feedbackText = "Good job! You have a solid understanding of this topic.";
        feedbackClass = "average";
    } else {
        feedbackText = "Keep practicing! You'll get better with more study.";
        feedbackClass = "poor";
    }
    
    feedbackElement.textContent = feedbackText;
    feedbackElement.className = `feedback ${feedbackClass}`;
}

// Restart the quiz
function restartQuiz() {
    switchScreen(resultsScreen, welcomeScreen);
}

// Fetch questions from Open Trivia DB API
async function fetchQuizQuestions(category, difficulty, amount) {
    let apiUrl = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
    
    if (category !== 'any') {
        apiUrl += `&category=${category}`;
    }
    
    if (difficulty !== 'any') {
        apiUrl += `&difficulty=${difficulty}`;
    }
    
    try {
        const response = await fetch(apiUrl);
        const data = await response.json();
        
        if (data.response_code === 0) {
            return data.results.map(question => ({
                question: decodeHtmlEntities(question.question),
                correctAnswer: decodeHtmlEntities(question.correct_answer),
                incorrectAnswers: question.incorrect_answers.map(answer => decodeHtmlEntities(answer))
            }));
        } else {
            throw new Error("API response error");
        }
    } catch (error) {
        console.log("Error fetching questions from API:", error);
        throw error;
    }
}

// Decode HTML entities in question text
function decodeHtmlEntities(text) {
    const textArea = document.createElement('textarea');
    textArea.innerHTML = text;
    return textArea.value;
}

// Fallback questions in case API is unavailable
function getFallbackQuestions() {
    return [
        {
            question: "What is the capital of France?",
            correctAnswer: "Paris",
            incorrectAnswers: ["London", "Berlin", "Madrid"]
        },
        {
            question: "Which planet is known as the Red Planet?",
            correctAnswer: "Mars",
            incorrectAnswers: ["Venus", "Jupiter", "Saturn"]
        },
        {
            question: "What is the largest mammal in the world?",
            correctAnswer: "Blue Whale",
            incorrectAnswers: ["Elephant", "Giraffe", "Polar Bear"]
        },
        {
            question: "Who painted the Mona Lisa?",
            correctAnswer: "Leonardo da Vinci",
            incorrectAnswers: ["Pablo Picasso", "Vincent van Gogh", "Michelangelo"]
        },
        {
            question: "What is the chemical symbol for gold?",
            correctAnswer: "Au",
            incorrectAnswers: ["Ag", "Fe", "Cu"]
        },
        {
            question: "Which language is primarily spoken in Brazil?",
            correctAnswer: "Portuguese",
            incorrectAnswers: ["Spanish", "French", "English"]
        },
        {
            question: "What is the smallest prime number?",
            correctAnswer: "2",
            incorrectAnswers: ["1", "3", "5"]
        },
        {
            question: "Which element has the atomic number 1?",
            correctAnswer: "Hydrogen",
            incorrectAnswers: ["Oxygen", "Carbon", "Helium"]
        },
        {
            question: "What year did World War II end?",
            correctAnswer: "1945",
            incorrectAnswers: ["1944", "1946", "1939"]
        },
        {
            question: "Who wrote 'Romeo and Juliet'?",
            correctAnswer: "William Shakespeare",
            incorrectAnswers: ["Charles Dickens", "Jane Austen", "Mark Twain"]
        }
    ];
}