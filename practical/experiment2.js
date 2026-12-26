
// Import Events module
const EventEmitter = require('events');

// Create a single EventEmitter object
const exam = new EventEmitter();

// Event 1: Exam Started
exam.on('examStarted', () => {
    console.log("\nExamination has started!");
});

// Event 2: Answer Submitted
exam.on('answerSubmitted', (rollNo, answer) => {
    console.log("\nAnswer Submitted Successfully");
    console.log("Roll Number:", rollNo);
    console.log("Submitted Answer:", answer);
});

// Event 3: Time Warning
exam.on('timeWarning', () => {
    console.log("\nWarning! Only 5 minutes remaining.");
});

// Event 4: Exam Completed
exam.on('examCompleted', () => {
    console.log("\nExamination has been completed.");
});

// Event 5: Exam Submitted
exam.on('examSubmitted', (rollNo) => {
    console.log("\nStudent with Roll Number", rollNo,
                "has submitted the examination.");
});

// Trigger all events
exam.emit('examStarted');

exam.emit('answerSubmitted', 101, 'EventEmitter in Node.js');

exam.emit('timeWarning');

exam.emit('examCompleted');

exam.emit('examSubmitted', 101);
