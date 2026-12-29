// File: result.js - The printable result sheet for every role

import { get } from "./database/db.js";
import { renderNavByRole } from "./utils.js";

const CURRENT_USER_ROLE = sessionStorage.getItem('role');
renderNavByRole(CURRENT_USER_ROLE);

const searchData = new URLSearchParams(window.location.search);
const studentAdmissionNo = searchData.get('admissionNo');
const term = searchData.get('term') || '';
const session = searchData.get('session') || '';

// each role has its own route for student details
const detailRoutes = {
  admin: '/dashboard/admin/students',
  teacher: '/dashboard/teacher/students',
  student: '/dashboard/student/me',
  guardian: '/student/guardian/ward'
};

const getData = (path) => get(path, (err, res) => { if (err) throw err; return res.data; });
const setText = (id, value) => document.querySelector(`#${id}`).textContent = value;
const inTerm = (grade) => grade.term === term && grade.school_session === session;
const totalOf = (grade) => Number(grade.firstCA) + Number(grade.secondCA) + Number(grade.exam);
const average = (list) => list.reduce((sum, g) => sum + totalOf(g), 0) / list.length;

function getGrade(totalScore) {

  if (totalScore < 30) return 'F';
  if (totalScore < 45) return 'E';
  if (totalScore < 50) return 'D';
  if (totalScore < 60) return 'C';
  if (totalScore < 70) return 'B';
  return 'A';
}

// position among classmates, only staff receive the whole class's scores
function getPosition(grades, students, student) {

  const classmates = students
    .filter(s => s.class_group === student.class_group && s.class_arm === student.class_arm)
    .map(s => grades.filter(g => g.student_id === s.student_id && inTerm(g)))
    .filter(list => list.length > 0)
    .map(average);
  const own = average(grades.filter(g => g.student_id === studentAdmissionNo && inTerm(g)));

  return classmates.filter(score => score > own).length + 1;
}

async function loadResult() {

  const students = [].concat(await getData(detailRoutes[CURRENT_USER_ROLE]));
  const student = students.find(s => s.student_id === studentAdmissionNo);
  if (!student) return;

  setText('resultStudentName', student.student_full_name
    || [student.student_lName, student.student_fName, student.student_mName].filter(Boolean).join(' '));
  setText('resultAdmissionNo', student.student_id);
  setText('resultClass', `${student.class_group} ${student.class_arm}`);
  setText('resultTermLabel', `${term.toUpperCase()} TERM`);
  setText('resultSessionLabel', session);

  const grades = await getData('/grade/all');
  const list = grades.filter(g => g.student_id === studentAdmissionNo && inTerm(g));
  const body = document.querySelector('#resultRowsBody');

  if (list.length === 0) {
    body.innerHTML = '<tr><td colspan="6"><div class="empty-state">Result not uploaded</div></td></tr>';
    return;
  }

  body.replaceChildren(...list.map(g => {
    const row = document.createElement('tr');
    [g.subject_name, g.firstCA, g.secondCA, g.exam, totalOf(g), getGrade(totalOf(g))]
      .forEach(value => row.insertCell().textContent = value);
    return row;
  }));

  setText('resultAverage', `${average(list).toFixed(2)} %`);

  if (CURRENT_USER_ROLE === 'admin' || CURRENT_USER_ROLE === 'teacher' || CURRENT_USER_ROLE === 'guardian') {
    setText('resultPosition', getPosition(grades, students, student));
  }
}

document.querySelector('#printResultBtn').addEventListener('click', () => window.print());
loadResult().catch(err => setText('resultStudentName', err.message));