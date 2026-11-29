// ======================================
// 1. SELECT ELEMENTS
// ======================================

const currentOperand = document.querySelector(".current-operand");
const previousOperand = document.querySelector(".previous-operand");

let lastAnswer = 0;
let justCalculated = false;


// ======================================
// 2. CUTE CLICK SOUND
// ======================================

let audioContext;

function playCuteClick() {
    const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

    if (!audioContext) {
        audioContext = new AudioContextClass();
    }

    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();

    oscillator.type = "sine";

    oscillator.frequency.setValueAtTime(700, audioContext.currentTime);

    oscillator.frequency.exponentialRampToValueAtTime(
        420,
        audioContext.currentTime + 0.08
    );

    volume.gain.setValueAtTime(0.0001, audioContext.currentTime);

    volume.gain.exponentialRampToValueAtTime(
        0.12,
        audioContext.currentTime + 0.01
    );

    volume.gain.exponentialRampToValueAtTime(
        0.0001,
        audioContext.currentTime + 0.1
    );

    oscillator.connect(volume);
    volume.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.1);
}

document.querySelectorAll(".buttons button").forEach(button => {
    button.addEventListener("click", playCuteClick);
});


// ======================================
// 3. HELPER FUNCTIONS
// ======================================

function resetAfterCalculation() {
    if (justCalculated || currentOperand.textContent === "Error") {
        currentOperand.textContent = "0";
        previousOperand.textContent = "";
        justCalculated = false;
    }
}

function appendValue(value) {
    let expression = currentOperand.textContent;

    if (expression === "Error") {
        expression = "0";
        previousOperand.textContent = "";
    }

    if (justCalculated) {
        if (/^[0-9.]$/.test(value) || value === "√(" || value === "(") {
            expression = "0";
            previousOperand.textContent = "";
        }

        justCalculated = false;
    }

    if (value === "√(" && expression === "0") {
        currentOperand.textContent = "√(";
        return;
    }

    if (
        expression === "0" &&
        ![")", "+", "-", "*", "/", "^", "!"].includes(value)
    ) {
        currentOperand.textContent = value;
    } else {
        currentOperand.textContent = expression + value;
    }
}


// ======================================
// 4. NUMBER AND OPERATOR BUTTONS
// ======================================

document.querySelectorAll("[data-value]").forEach(button => {

    button.addEventListener("click", () => {

        const value = button.getAttribute("data-value");

        appendValue(value);

    });

});


// ======================================
// 5. DECIMAL BUTTON
// ======================================

const decimalButton = document.querySelector("[data-decimal]");

decimalButton.addEventListener("click", () => {

    let expression = currentOperand.textContent;

    if (expression === "Error" || justCalculated) {
        expression = "0";
        previousOperand.textContent = "";
        justCalculated = false;
    }

    const parts = expression.split(/[+\-*/^()√!πe]/);
    const lastPart = parts[parts.length - 1];

    if (!lastPart.includes(".")) {
        currentOperand.textContent += ".";
    }

});


// ======================================
// 6. DELETE BUTTON
// ======================================

const deleteButton = document.querySelector("[data-delete]");

deleteButton.addEventListener("click", () => {

    let expression = currentOperand.textContent;

    if (expression === "Error" || justCalculated) {
        currentOperand.textContent = "0";
        previousOperand.textContent = "";
        justCalculated = false;
        return;
    }

    expression = expression.slice(0, -1);

    currentOperand.textContent = expression || "0";

});


// ======================================
// 7. CLEAR BUTTON
// ======================================

const clearButton = document.querySelector("[data-clear]");

clearButton.addEventListener("click", () => {

    currentOperand.textContent = "0";
    previousOperand.textContent = "";
    justCalculated = false;

});


// ======================================
// 8. CALCULATOR PARSER
// ======================================

function calculate(expression) {

    const cleanTokens = expression.match(
        /abs|sin|cos|tan|log|ln|\d+(?:\.\d*)?|\.\d+|[+\-*/^√()πe!]/g
    );

    if (!cleanTokens || cleanTokens.join("") !== expression) {
        throw new Error("Invalid expression");
    }

    let position = 0;


    // ADDITION AND SUBTRACTION

    function parseExpression() {

        let result = parseTerm();

        while (
            cleanTokens[position] === "+" ||
            cleanTokens[position] === "-"
        ) {

            const operator = cleanTokens[position++];
            const next = parseTerm();

            if (operator === "+") {
                result += next;
            } else {
                result -= next;
            }

        }

        return result;
    }


    // MULTIPLICATION AND DIVISION

    function parseTerm() {

        let result = parseUnary();

        while (position < cleanTokens.length) {

            const token = cleanTokens[position];

            if (token === "*" || token === "/") {

                position++;

                const next = parseUnary();

                if (token === "*") {
                    result *= next;
                } else {

                    if (next === 0) {
                        throw new Error("Division by zero");
                    }

                    result /= next;
                }

            } else if (
                token === "(" ||
                token === "√" ||
                token === "π" ||
                token === "e" ||
                ["abs", "sin", "cos", "tan", "log", "ln"].includes(token) ||
                /^\d/.test(token) ||
                token.startsWith(".")
            ) {

                // IMPLICIT MULTIPLICATION
                result *= parseUnary();

            } else {
                break;
            }

        }

        return result;
    }


    // POSITIVE AND NEGATIVE NUMBERS

    function parseUnary() {

        if (cleanTokens[position] === "+") {
            position++;
            return parseUnary();
        }

        if (cleanTokens[position] === "-") {
            position++;
            return -parseUnary();
        }

        return parsePower();
    }


    // FACTORIAL

    function factorial(number) {

        if (
            !Number.isInteger(number) ||
            number < 0 ||
            number > 170
        ) {
            throw new Error("Invalid factorial");
        }

        let result = 1;

        for (let i = 1; i <= number; i++) {
            result *= i;
        }

        return result;
    }


    // POWERS AND FACTORIAL

    function parsePower() {

        let result = parsePrimary();

        while (cleanTokens[position] === "!") {
            position++;
            result = factorial(result);
        }

        if (cleanTokens[position] === "^") {
            position++;
            result = Math.pow(result, parseUnary());
        }

        return result;
    }


    // NUMBERS, FUNCTIONS, PARENTHESES AND CONSTANTS

    function parsePrimary() {

        const token = cleanTokens[position++];

        if (!token) {
            throw new Error("Invalid expression");
        }


        // MATHEMATICAL FUNCTIONS

        if (["abs", "sin", "cos", "tan", "log", "ln"].includes(token)) {

            if (cleanTokens[position] !== "(") {
                throw new Error("Missing parenthesis");
            }

            position++;

            const number = parseExpression();

            if (cleanTokens[position] !== ")") {
                throw new Error("Missing parenthesis");
            }

            position++;

            if (token === "abs") {
                return Math.abs(number);
            }

            if (token === "sin") {
                return Math.sin(number * Math.PI / 180);
            }

            if (token === "cos") {
                return Math.cos(number * Math.PI / 180);
            }

            if (token === "tan") {

                const radians = number * Math.PI / 180;

                if (Math.abs(Math.cos(radians)) < 1e-12) {
                    throw new Error("Math error");
                }

                return Math.tan(radians);
            }

            if (token === "log") {

                if (number <= 0) {
                    throw new Error("Invalid number");
                }

                return Math.log10(number);
            }

            if (token === "ln") {

                if (number <= 0) {
                    throw new Error("Invalid number");
                }

                return Math.log(number);
            }

        }


        // SQUARE ROOT

        if (token === "√") {

            if (cleanTokens[position] !== "(") {
                throw new Error("Missing parenthesis");
            }

            position++;

            const result = parseExpression();

            if (cleanTokens[position] !== ")") {
                throw new Error("Missing parenthesis");
            }

            position++;

            if (result < 0) {
                throw new Error("Invalid square root");
            }

            return Math.sqrt(result);
        }


        // PARENTHESES

        if (token === "(") {

            const result = parseExpression();

            if (cleanTokens[position] !== ")") {
                throw new Error("Missing parenthesis");
            }

            position++;

            return result;
        }


        // PI

        if (token === "π") {
            return Math.PI;
        }


        // EULER'S NUMBER

        if (token === "e") {
            return Math.E;
        }


        // NUMBERS

        const number = Number(token);

        if (!Number.isFinite(number)) {
            throw new Error("Invalid number");
        }

        return number;
    }


    const result = parseExpression();

    if (position !== cleanTokens.length) {
        throw new Error("Invalid expression");
    }

    if (!Number.isFinite(result)) {
        throw new Error("Math error");
    }

    return Number.parseFloat(result.toPrecision(12));

}


// ======================================
// 9. EQUALS BUTTON
// ======================================

const equalsButton = document.querySelector("[data-equals]");

equalsButton.addEventListener("click", () => {

    const expression = currentOperand.textContent;

    try {

        const result = calculate(expression);

        lastAnswer = result;

        previousOperand.textContent = expression + " =";
        currentOperand.textContent = result;

        justCalculated = true;

    } catch (error) {

        currentOperand.textContent = error.message;
        justCalculated = false;

    }

});


// ======================================
// 10. TRIGONOMETRIC AND LOG FUNCTIONS
// ======================================

document.querySelectorAll("[data-function]").forEach(button => {

    button.addEventListener("click", () => {

        const functionName = button.getAttribute("data-function");

        let expression = currentOperand.textContent;

        if (expression === "Error" || justCalculated) {
            expression = "";
            previousOperand.textContent = "";
            justCalculated = false;
        }

        if (expression === "0") {
            expression = "";
        }

        if (/[0-9)πe!]$/.test(expression)) {
            expression += "*";
        }

        currentOperand.textContent = expression + functionName + "(";

    });

});


// ======================================
// 11. PI BUTTON
// ======================================

const piButton = document.querySelector('[data-constant="pi"]');

piButton.addEventListener("click", () => {

    let expression = currentOperand.textContent;

    if (expression === "Error" || justCalculated) {
        expression = "";
        previousOperand.textContent = "";
        justCalculated = false;
    }

    if (expression === "0") {
        expression = "";
    }

    if (/[0-9)πe!]$/.test(expression)) {
        expression += "*";
    }

    currentOperand.textContent = expression + "π";

});


// ======================================
// 12. EULER'S NUMBER BUTTON
// ======================================

const eButton = document.querySelector('[data-constant="e"]');

eButton.addEventListener("click", () => {

    let expression = currentOperand.textContent;

    if (expression === "Error" || justCalculated) {
        expression = "";
        previousOperand.textContent = "";
        justCalculated = false;
    }

    if (expression === "0") {
        expression = "";
    }

    if (/[0-9)πe!]$/.test(expression)) {
        expression += "*";
    }

    currentOperand.textContent = expression + "e";

});


// ======================================
// 13. PLUS / MINUS BUTTON
// ======================================

const signButton = document.querySelector("[data-sign]");

signButton.addEventListener("click", () => {

    const expression = currentOperand.textContent;

    if (expression === "Error" || expression === "0") {
        return;
    }

    if (justCalculated) {
        previousOperand.textContent = "";
        justCalculated = false;
    }

    currentOperand.textContent = "-(" + expression + ")";

});


// ======================================
// 14. ANS BUTTON
// ======================================

const ansButton = document.querySelector("[data-ans]");

ansButton.addEventListener("click", () => {

    let expression = currentOperand.textContent;

    if (expression === "Error" || justCalculated) {
        expression = "";
        previousOperand.textContent = "";
        justCalculated = false;
    }

    if (expression === "0") {
        expression = "";
    }

    if (/[0-9)πe!]$/.test(expression)) {
        expression += "*";
    }

    currentOperand.textContent = expression + String(lastAnswer);

});


// ======================================
// 15. SQUARE BUTTON x²
// ======================================

const squareButton = document.querySelector("[data-square]");

squareButton.addEventListener("click", () => {

    let expression = currentOperand.textContent;

    if (expression === "Error" || expression === "0") {
        return;
    }

    if (justCalculated) {
        previousOperand.textContent = "";
        justCalculated = false;
    }

    currentOperand.textContent = "(" + expression + ")^2";

});


// ======================================
// 16. PERCENTAGE BUTTON %
// ======================================

const percentButton = document.querySelector("[data-percent]");

percentButton.addEventListener("click", () => {

    let expression = currentOperand.textContent;

    if (expression === "Error" || expression === "0") {
        return;
    }

    if (justCalculated) {
        previousOperand.textContent = "";
        justCalculated = false;
    }

    currentOperand.textContent = "(" + expression + ")/100";

});


// ======================================
// 17. ABSOLUTE VALUE BUTTON |x|
// ======================================

const absButton = document.querySelector("[data-abs]");

absButton.addEventListener("click", () => {

    let expression = currentOperand.textContent;

    if (expression === "Error" || expression === "0") {
        return;
    }

    if (justCalculated) {
        previousOperand.textContent = "";
        justCalculated = false;
    }

    currentOperand.textContent = "abs(" + expression + ")";

});
// Register Service Worker
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .then(() => console.log("Waguri PWA is ready! ♡"))
            .catch(error => console.log("Service Worker error:", error));
    });
}
