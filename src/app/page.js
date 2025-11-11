// src/app/page.js

"use client";

import { useState, useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import styles from "./page.module.css";
import { funnyVideos } from "./funnyVideos";

const playlistId = "PLD72Ylz-Y01vcGTYmEaN9nz02o0yZMWy8";

// Exercise types
const MULTIPLICATION_BASIC = "MULTIPLICATION_BASIC";
const DIVISION_BASIC = "DIVISION_BASIC";
const MULTIPLICATION_DISTRIBUTIVE = "MULTIPLICATION_DISTRIBUTIVE";

const QUESTION_TIMER = 15; // 15 seconds per question

function getRandomVideo(videos) {
  if (!videos || videos.length === 0) return null;
  
  // Get shown video IDs from session storage
  const shownVideoIds = JSON.parse(sessionStorage.getItem('shownVideoIds') || '[]');
  
  // Filter out already shown videos
  const availableVideos = videos.filter((video, index) => !shownVideoIds.includes(index));
  
  // If all videos have been shown, reset the tracking
  if (availableVideos.length === 0) {
    sessionStorage.removeItem('shownVideoIds');
    return videos[Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / (0xFFFFFFFF + 1) * videos.length)];
  }
  
  // Use crypto.getRandomValues for better randomness
  const randomIndex = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / (0xFFFFFFFF + 1) * availableVideos.length);
  const selectedVideo = availableVideos[randomIndex];
  
  // Track this video as shown
  const videoId = videos.indexOf(selectedVideo);
  shownVideoIds.push(videoId);
  sessionStorage.setItem('shownVideoIds', JSON.stringify(shownVideoIds));
  
  return selectedVideo;
}

export default function Home() {
  // State variables
  const [num1, setNum1] = useState(null);
  const [num2, setNum2] = useState(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackClass, setFeedbackClass] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [highestStreak, setHighestStreak] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [showNext, setShowNext] = useState(false);
  const totalQuestions = 20;
  const answerInputRef = useRef(null);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIMER);
  const [timerActive, setTimerActive] = useState(false);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [questionQueue, setQuestionQueue] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [failedQuestions, setFailedQuestions] = useState([]);
  const [gameOver, setGameOver] = useState(false);

  // New state variables
  const [gameMode, setGameMode] = useState("selecting");
  const [currentExerciseType, setCurrentExerciseType] = useState(null);
  const [showHint, setShowHint] = useState(false);

  // Streak milestones for celebrations
  const streakMilestones = [3, 5, 7, 10];

  // Animation functions
  function launchConfetti() {
    var duration = 2 * 1000;
    var animationEnd = Date.now() + duration;
    var defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    var interval = setInterval(function () {
      var timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      var particleCount = 50 * (timeLeft / duration);
      confetti(Object.assign({}, defaults, { particleCount: particleCount, origin: { x: Math.random(), y: Math.random() - 0.2 } }));
    }, 250);
  }

  function getRandomVideoFromPlaylist(playlistId, maxVideos) {
    const randomIndex = Math.floor(Math.random() * maxVideos) + 1;
    return "https://www.youtube.com/embed/videoseries?list=" + playlistId + "&index=" + randomIndex;
  }

  function launchFireworks() {
    var duration = 2 * 1000;
    var animationEnd = Date.now() + duration;
    var interval = setInterval(function () {
      var timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      confetti({ particleCount: 100, startVelocity: 50, spread: 120, ticks: 80, origin: { x: Math.random(), y: 1 }, colors: ["#FF0000", "#FFD700", "#FF8C00", "#FF69B4", "#FFB6C1"], gravity: 1.2, scalar: 0.8, shapes: ["star"] });
    }, 150);
  }

  function launchBubbles() {
    var duration = 3 * 1000;
    var animationEnd = Date.now() + duration;
    var skew = 1;
    function randomInRange(min, max) { return Math.random() * (max - min) + min; }
    var interval = setInterval(function () {
      var timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      var ticks = Math.max(200, 500 * (timeLeft / duration));
      skew = Math.max(0.8, skew - 0.001);
      confetti({ particleCount: 1, startVelocity: 0, ticks: ticks, origin: { x: Math.random(), y: (Math.random() * skew) - 0.2 }, colors: ["#ffffff"], shapes: ["circle"], gravity: randomInRange(0.4, 0.6), scalar: randomInRange(0.4, 1), drift: randomInRange(-0.4, 0.4) });
    }, 150);
  }

  function launchStars() {
    var duration = 2 * 1000;
    var animationEnd = Date.now() + duration;
    var interval = setInterval(() => {
      var timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      confetti({ particleCount: 2, angle: 60, spread: 55, origin: { x: 0 }, colors: ["#FF0000", "#FFD700", "#FF8C00", "#FF69B4", "#FFB6C1"] });
      confetti({ particleCount: 2, angle: 120, spread: 55, origin: { x: 1 }, colors: ["#FF0000", "#FFD700", "#FF8C00", "#FF69B4", "#FFB6C1"] });
    }, 250);
  }

  const animations = [launchFireworks, launchConfetti, launchBubbles, launchStars];

  // Timer useEffect
  useEffect(() => {
    let timer;
    if (timerActive && timeLeft > 0 && !gameOver && !showNext && currentExerciseType === MULTIPLICATION_BASIC) {
      timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (timeLeft === 0 && timerActive && currentExerciseType === MULTIPLICATION_BASIC) {
      handleTimeUp();
    }
    return () => clearInterval(timer);
  }, [timeLeft, timerActive, gameOver, showNext, currentExerciseType]);

  // Time's up handler
  function handleTimeUp() {
    setTimerActive(false);
    const correctAnswer = num1 * num2;
    setFeedback("Time's up! The answer is " + correctAnswer);
    setFeedbackClass("incorrect");
    setStreak(0);
    updateStreak();
    if (typeof num1 === 'number' && typeof num2 === 'number') {
       setFailedQuestions((prev) => [...prev, { type: currentExerciseType, operands: [num1, num2], answer: correctAnswer }]);
    }
    setShowNext(true);
  }

   // useEffect to start game when mode changes to 'playing' and type is set
   useEffect(() => {
    if (gameMode === 'playing' && currentExerciseType) {
      startGame();
    }
   }, [gameMode, currentExerciseType]);

  // Helper function
  function getRandomNumber(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  // Question generation functions
  function generateBasicMultiplicationNumber() {
    return getRandomNumber(4, 10);
  }

  function generateDivisionProblem() {
    const divisor = getRandomNumber(2, 12);
    const quotient = getRandomNumber(2, 12);
    const dividend = divisor * quotient;
    if (dividend > 200) {
        return generateDivisionProblem();
    }
    return {
      num1: dividend,
      num2: divisor,
    };
  }

  function generateDistributiveProblem() {
    const num1 = getRandomNumber(2, 9);
    const num2 = getRandomNumber(11, 19);
    return {
      num1: num1,
      num2: num2,
    };
  }

  // startGame function
  function startGame() {
    setQuestionsAnswered(0);
    setScore(0);
    setStreak(0);
    setHighestStreak(0);
    setFailedQuestions([]);
    setShowNext(false);
    setUserAnswer("");
    setFeedback("");
    setFeedbackClass("");
    setShowHint(false);
    setIsAnswerSubmitted(false);
    setGameOver(false);

    const isTimed = currentExerciseType === MULTIPLICATION_BASIC;
    setTimeLeft(isTimed ? QUESTION_TIMER : 0);
    setTimerActive(isTimed);

    const newQuestionQueue = [];
    const questionsNeeded = totalQuestions;

    for (let i = 0; i < questionsNeeded; i++) {
      let problem;
      switch (currentExerciseType) {
        case MULTIPLICATION_BASIC:
          const n1 = generateBasicMultiplicationNumber();
          const n2 = generateBasicMultiplicationNumber();
          problem = {
            type: MULTIPLICATION_BASIC,
            operands: [n1, n2],
            answer: n1 * n2,
          };
          break;
        case DIVISION_BASIC:
          const divisionProblem = generateDivisionProblem();
          problem = {
            type: DIVISION_BASIC,
            operands: [divisionProblem.num1, divisionProblem.num2],
            answer: divisionProblem.num1 / divisionProblem.num2,
          };
          break;
        case MULTIPLICATION_DISTRIBUTIVE:
          const distributiveProblem = generateDistributiveProblem();
          problem = {
            type: MULTIPLICATION_DISTRIBUTIVE,
            operands: [distributiveProblem.num1, distributiveProblem.num2],
            answer: distributiveProblem.num1 * distributiveProblem.num2,
          };
          break;
        default:
          console.error("Unknown exercise type in startGame:", currentExerciseType);
          return;
      }
      newQuestionQueue.push(problem);
    }

    setQuestionQueue(newQuestionQueue);
    setCurrentQuestionIndex(0);

    if (newQuestionQueue.length > 0) {
      loadQuestion(newQuestionQueue[0]);
    } else {
      console.error("Question queue is empty after generation.");
      setFeedback("Error generating questions.");
    }
  }

  // loadQuestion function
  function loadQuestion(question) {
    if (question && question.operands && question.operands.length === 2) {
      setNum1(question.operands[0]);
      setNum2(question.operands[1]);
      setShowHint(false);
      setIsAnswerSubmitted(false);
      setUserAnswer("");
      setFeedback("");
      setFeedbackClass("");
       setTimeout(() => {
         if (answerInputRef.current) {
           answerInputRef.current.focus();
         }
       }, 0);
    } else {
      console.error("Invalid question data in loadQuestion:", question);
      setFeedback("Error loading question.");
      setGameOver(true);
    }
  }

  // checkAnswer function
  function checkAnswer() {
    if (currentQuestionIndex >= questionQueue.length) {
        console.error("Attempted to check answer beyond question queue length.");
        return;
    }

    const currentQuestion = questionQueue[currentQuestionIndex];
    if (!currentQuestion || typeof currentQuestion.answer !== 'number') {
        console.error("Invalid current question or answer:", currentQuestion);
        setFeedback("Error checking answer.");
        return;
    }

    const correctAnswer = currentQuestion.answer;
    if (currentExerciseType === MULTIPLICATION_BASIC) {
      setTimerActive(false);
    }

    const parsedUserAnswer = parseInt(userAnswer, 10);

    if (isNaN(parsedUserAnswer)) {
      setFeedback("Please enter a valid number.");
      setFeedbackClass("incorrect");
      return;
    }

    setIsAnswerSubmitted(true);

    if (parsedUserAnswer === correctAnswer) {
      setStreak((prev) => prev + 1);
      setScore((prev) => prev + 1);
      setFeedback("Correct! Great job!");
      setFeedbackClass("correct");
      updateStreak();
      checkForCelebration();
      setShowNext(true);
    } else {
     setFeedback("Oops! The correct answer is " + correctAnswer + ".");
    setFeedbackClass("incorrect");
    setStreak(0);
      updateStreak();
      setFailedQuestions((prev) => [...prev, { ...currentQuestion }]);
      setShowNext(true);
    }
  }

  // useEffect to focus input
  useEffect(() => {
    if (gameMode === 'playing' && !isAnswerSubmitted && answerInputRef.current) {
      answerInputRef.current.focus();
    }
  }, [gameMode, isAnswerSubmitted, currentQuestionIndex]);

  // updateStreak function
  function updateStreak() {
    setStreak((currentStreak) => {
      if (currentStreak > highestStreak) {
        setHighestStreak(currentStreak);
      }
      return currentStreak;
    });
  }

  // checkForCelebration function
  function checkForCelebration() {
    if (streakMilestones.includes(streak + 1)) {
      const randomAnimation = animations[Math.floor(Math.random() * animations.length)];
      randomAnimation();
    }
  }

  // nextQuestion function
  function nextQuestion() {
    setQuestionsAnswered((prev) => prev + 1);
    const nextIndex = currentQuestionIndex + 1;

    if (nextIndex < questionQueue.length) {
      setCurrentQuestionIndex(nextIndex);
      loadQuestion(questionQueue[nextIndex]);
      setUserAnswer("");
      setFeedback("");
      setFeedbackClass("");
      setIsAnswerSubmitted(false);
      setShowHint(false);
      if (currentExerciseType === MULTIPLICATION_BASIC) {
        setTimeLeft(QUESTION_TIMER);
        setTimerActive(true);
      }
    } else {
      setTimeout(showFinalScore, 500);
    }
    setShowNext(false);
  }

  // showFinalScore function
  function showFinalScore() {
    setGameOver(true);
    setTimerActive(false);
  }

  // restartGame function
  function restartGame() {
    setGameMode("selecting");
    setNum1(null);
    setNum2(null);
    setCurrentExerciseType(null);
    setGameOver(false);
    setScore(0);
    setStreak(0);
    setHighestStreak(0);
    setQuestionsAnswered(0);
    setFailedQuestions([]);
    setUserAnswer("");
    setFeedback("");
    setFeedbackClass("");
    setShowHint(false);
    setShowNext(false);
    setIsAnswerSubmitted(false);
    setTimeLeft(QUESTION_TIMER);
    setTimerActive(false);
  }

  // handleNext button click
  function handleNext() {
    nextQuestion();
    setShowNext(false);
    setUserAnswer("");
    setFeedback("");
    setFeedbackClass("");
    setIsAnswerSubmitted(false);
  }

  // toggleHint function
  function toggleHint() {
    setShowHint(!showHint);
  }

  // Render topic selection buttons
  function renderTopicButtons() {
    return (
      <div className={styles.topicSelection}>
        <h2>Choose a Topic:</h2>
        <button className={styles.btn} onClick={() => { setCurrentExerciseType(MULTIPLICATION_BASIC); setGameMode("playing"); }}>
          Multiplication (4-10, Timed)
        </button>
        <button className={styles.btn} onClick={() => { setCurrentExerciseType(DIVISION_BASIC); setGameMode("playing"); }}>
          Division (Products up to 200)
        </button>
        <button className={styles.btn} onClick={() => { setCurrentExerciseType(MULTIPLICATION_DISTRIBUTIVE); setGameMode("playing"); }}>
          Distributive Property (e.g., 7x13)
        </button>
      </div>
    );
  }

  // Render the question
  function renderQuestionArea() {
    let questionText = "Loading...";
    if (num1 === null || num2 === null || currentQuestionIndex >= questionQueue.length) {
      return <p>Loading question...</p>;
    }

    const currentQuestion = questionQueue[currentQuestionIndex];

    switch (currentQuestion.type) {
      case MULTIPLICATION_BASIC:
        questionText = `What is ${num1} × ${num2}?`;
        break;
      case DIVISION_BASIC:
        questionText = `What is ${num1} ÷ ${num2}?`;
        break;
      case MULTIPLICATION_DISTRIBUTIVE:
        questionText = `What is ${num1} × ${num2}?`;
        break;
      default:
        questionText = "Error: Unknown question type";
    }

    return (
      <>
        <div className={styles.question}>{questionText}</div>
        {currentQuestion.type === MULTIPLICATION_DISTRIBUTIVE && (
          <div className={styles.hintContainer}>
            {!showHint && (
              <button className={styles.hintButton} onClick={toggleHint}>
                Show Hint
              </button>
            )}
            {showHint && (
              <div className={styles.hint}>
                Hint: {num1} * ({Math.floor(num2 / 10)}0 + {num2 % 10})
              </div>
            )}
          </div>
        )}
      </>
    );
  }

  // Main component return
  return (
    <div className={styles.container}>
      <h1>Fun Math Practice</h1>
      {gameMode === "selecting" ? (
        renderTopicButtons()
      ) : !gameOver ? (
        <>
          <div className={styles.score}>Score: {score}</div>
          <div className={styles.streak}>Streak: {streak}</div>
          {renderQuestionArea()}
          {currentExerciseType === MULTIPLICATION_BASIC && (
            <div className={styles.timer}>
              Time left: {timeLeft}s
              <div
                className={styles.timerBar}
                style={{
                  width: (timeLeft / QUESTION_TIMER) * 100 + "%",
                  backgroundColor: timeLeft <= 5 ? "#ff1744" : "#00e676",
                }}
              />
            </div>
          )}
          <input
            type="number"
            className={styles.answer}
            placeholder="Your answer"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !isAnswerSubmitted) {
                checkAnswer();
              }
            }}
            ref={answerInputRef}
            disabled={isAnswerSubmitted || num1 === null}
          />
          <button
            onClick={checkAnswer}
            className={styles.btn}
            disabled={isAnswerSubmitted || userAnswer === "" || num1 === null}
          >
            Submit
          </button>
          <div className={styles.feedback + " " + styles[feedbackClass]}>
            {feedback || "\u00A0"}
          </div>
          {showNext && (
            <button
              onClick={handleNext}
              className={styles.btn}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleNext();
                }
              }}
            >
              Next Question &rarr;
            </button>
          )}
          <div className={styles.progressBar}>
            <div
              className={styles.progress}
              style={{
                width: (questionsAnswered / totalQuestions) * 100 + "%",
                backgroundColor: questionsAnswered === totalQuestions ? 'green' : '#007bff',
              }}
            />
          </div>
        </>
      ) : (
        <div className={styles.endGame}>
          <h2>Well Done!</h2>
          <p>
            Your final score is {score} out of {totalQuestions}.
          </p>
          <p>Your highest streak was {highestStreak}.</p>
          {score > 17 ? (
            <div className={styles.videoContainer}>
              <h3>Celebrate with this video!</h3>
              <iframe
                width="560"
                height="315"
                src={getRandomVideo(funnyVideos).link}
                title="YouTube video player"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : null}
          <button onClick={restartGame} className={styles.btn}>
            Play Again
          </button>
          {failedQuestions.length > 0 ? (
            <>
              <h3>Questions to Review:</h3>
              <ul className={styles.failedQuestionsList}>
                {failedQuestions.map((question, index) => {
                  let questionStr = "";
                  if (question.type === DIVISION_BASIC) {
                    questionStr = `${question.operands[0]} ÷ ${question.operands[1]} = ${question.answer}`;
                  } else if (question.type === MULTIPLICATION_DISTRIBUTIVE) {
                    questionStr = `${question.operands[0]} × ${question.operands[1]} = ${question.answer} (Distributive)`;
                  } else {
                    questionStr = `${question.operands[0]} × ${question.operands[1]} = ${question.answer}`;
                  }
                  return (
                    <li key={index}>
                      {questionStr}
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p>Great job! You got all the questions correct! 🎉</p>
          )}
        </div>
      )}
    </div>
  );
}
