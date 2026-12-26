
const EventEmitter = require('events');

// Create custom EventEmitter object
const attendance = new EventEmitter();

// Counters
let presentCount = 0;
let absentCount = 0;

// Event 1: Student Present
attendance.on('studentPresent', (name, rollNo, subject) => {
    presentCount++;

    console.log("\n--- Student Present ---");
    console.log("Name:", name);
    console.log("Roll Number:", rollNo);
    console.log("Subject:", subject);
    console.log("Attandance: present");
});

// Event 2: Student Absent
attendance.on('studentAbsent', (name, rollNo) => {
    absentCount++;

    console.log("\n--- Student Absent ---");
    console.log("Name:", name);
    console.log("Roll Number:", rollNo);
    console.log("Notification: Student is Absent");
});

// Event 3: Attendance Summary
attendance.on('attendanceSummary', () => {
    console.log("\n--- Attendance Summary ---");
    console.log("Total Present Students:", presentCount);
    console.log("Total Absent Students:", absentCount);
    console.log("Total Students:", presentCount + absentCount);
});

// Taking input
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

rl.question("Enter student name: ", (name) => {
    rl.question("Enter roll number: ", (rollNo) => {
        rl.question("Enter subject: ", (subject) => {

            // Trigger present event
            attendance.emit('studentPresent', name, rollNo, subject);

            // Trigger absent event (example)
            attendance.emit('studentAbsent', "Rahul", 102);

            // Trigger summary event
            attendance.emit('attendanceSummary');

            rl.close();
        });
    });
});
