// File: attendance.js - Page script for attendance: loads data and handles user actions

import { getAllAttendance, getAllAttendanceClass } from "./services/admin_services/attendance.service.js";
import { createRecord, getAllAttendanceTeacher, getClassAttendanceTeacher, getCurrentAttendance, updateStudentRecord } from "./services/teacher_services/attendance.service.js";
import { getClassStudents, getMyDetails } from "./services/teacher_services/dashboard.js";
import { get } from "./database/db.js";
import { createNotification, getCurrentDate, loadClass, renderNavByRole } from "./utils.js";

const CURRENT_USER_ROLE = sessionStorage.getItem('role');
const CURRENT_USER_ID = sessionStorage.getItem('userId');

let domain_id;
let group_id;
let arm_id;

renderNavByRole(CURRENT_USER_ROLE);

/* ------------------------------------------------------------------ *
 *  Layout: admin hides mark + roster cards, teacher hides admin filters
 * ------------------------------------------------------------------ */
function renderHTML() {
  // Cards in order: 0=mark, 1=roster, 2=lookup, 3=history
  const cards = document.querySelectorAll('main > .card');

  if (CURRENT_USER_ROLE === 'admin') {
    cards[0].style.display = 'none';
    cards[1].style.display = 'none';
  } else if (CURRENT_USER_ROLE === 'guardian') {
    // view only: no marking, no roster, no class pickers
    cards[0].style.display = 'none';
    cards[1].style.display = 'none';
    document.querySelector('#dailySummaryGrid').style.display = 'none';
    ['#lookupClassDomain', '#lookupClassGroup', '#lookupClassArm',
      '#historyClassFilterDomain', '#historyClassFilterGroup', '#historyClassFilterArm']
      .forEach(sel => document.querySelector(sel).closest('.field').style.display = 'none');
    document.querySelector('#lookupDayBtn').addEventListener('click', lookUpWardDay);
  } else if (CURRENT_USER_ROLE === 'teacher') {
    cards[0].style.display = 'block';
    cards[1].style.display = 'block';
    // The three class filter fields in the history card are admin-only
    ['#historyClassFilterDomain', '#historyClassFilterGroup', '#historyClassFilterArm']
      .forEach(sel => {
        const el = document.querySelector(sel);
        if (el) el.closest('.field').style.display = 'none';
      });
  }
}

/* ------------------------------------------------------------------ *
 *  Teacher: header + lookup replacement text
 * ------------------------------------------------------------------ */
if (CURRENT_USER_ROLE === 'admin') {
  loadClass('lookupClassDomain', 'lookupClassGroup', 'lookupClassArm');
  document.querySelector('#lookupDayBtn').addEventListener('click', getAttendance);
}

async function loadClassData() {
  const data = await getMyDetails(CURRENT_USER_ID, (err) => {
    if (err) createNotification('attendanceAlert', err.message, 'error');
  });

  document.querySelector('#domain').textContent = data.domain_name.toUpperCase();
  document.querySelector('#group').textContent = data.group_name;
  document.querySelector('#arm').textContent = data.arm_name;
  document.querySelector('#date').textContent = getCurrentDate();

  domain_id = data.domain_id;
  group_id = data.group_id;
  arm_id = data.arm_id;

  const replacements = [
    ['#lookupClassDomain', 'lookUpDomain', data.domain_name.toUpperCase()],
    ['#lookupClassGroup', 'lookUpGroup', data.group_name],
    ['#lookupClassArm', 'lookUpArm', data.arm_name],
  ];
  replacements.forEach(([sel, id, text]) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const p = document.createElement('p');
    p.id = id;
    p.textContent = text;
    el.replaceWith(p);
  });
}

/* ------------------------------------------------------------------ *
 *  Teacher: roster build (shared by load + update paths)
 * ------------------------------------------------------------------ */
async function getStudents() {
  const teacher = await getMyDetails(CURRENT_USER_ID, (err) => {
    if (err) createNotification('attendanceAlert', err.message, 'error');
  });
  return getClassStudents(teacher.arm_id, (err) => {
    if (err) createNotification('attendanceAlert', err.message, 'error');
  });
}

function statusCell(rowIndex, checkedStatus = null, disabled = false) {
  const cell = document.createElement('td');

  const presentLabel = document.createElement('label');
  const absentLabel = document.createElement('label');
  const presentRadio = document.createElement('input');
  const absentRadio = document.createElement('input');

  presentRadio.type = 'radio';
  presentRadio.name = `status_row_${rowIndex}`;
  presentRadio.id = `present_row_${rowIndex}`;
  presentRadio.value = 'present';

  absentRadio.type = 'radio';
  absentRadio.name = `status_row_${rowIndex}`;
  absentRadio.id = `absent_row_${rowIndex}`;
  absentRadio.value = 'absent';

  if (checkedStatus === 'present') presentRadio.checked = true;
  if (checkedStatus === 'absent') absentRadio.checked = true;

  presentRadio.disabled = disabled;
  absentRadio.disabled = disabled;

  presentLabel.htmlFor = presentRadio.id;
  presentLabel.textContent = 'present: ';
  absentLabel.htmlFor = absentRadio.id;
  absentLabel.textContent = 'absent: ';

  cell.append(presentLabel, presentRadio, absentLabel, absentRadio);
  return cell;
}

async function loadStudentList() {
  const attendanceRecordSheet = document.querySelector('#attendanceRosterBody');
  attendanceRecordSheet.innerHTML = '';

  const students = await getStudents();

  if (students.length === 0) {
    attendanceRecordSheet.innerHTML = `
      <tr><td colspan="4">
        <div class="empty-state">No available student/s</div>
      </td></tr>`;
    return;
  }

  students.forEach((student, i) => {
    const rowIndex = i + 1;
    const record = document.createElement('tr');
    const count = document.createElement('td');
    const admissionNo = document.createElement('td');
    const studentName = document.createElement('td');

    count.textContent = rowIndex;
    admissionNo.textContent = student.student_id;
    studentName.textContent = `${student.student_lName} ${student.student_fName} ${student.student_mName || ''}`.trim();

    record.append(count, admissionNo, studentName, statusCell(rowIndex));
    attendanceRecordSheet.appendChild(record);
  });
}

/* ------------------------------------------------------------------ *
 *  Teacher: read statuses back out of the roster
 * ------------------------------------------------------------------ */
function collectRoster() {
  const rows = Array.from(document.querySelectorAll('#attendanceRosterBody tr'))
    .filter(r => r.children.length === 4);

  return rows.map(row => {
    const present = row.querySelector('input[value="present"]');
    return {
      student_id: row.children[1].textContent.trim(),
      status: present && present.checked ? 'present' : 'absent',
    };
  });
}

function buildPayload() {
  return {
    form_teacher: CURRENT_USER_ID,
    class_domain: domain_id,
    class_group: group_id,
    class_arm: arm_id,
    attendance_record: collectRoster(),
  };
}

/* ------------------------------------------------------------------ *
 *  Teacher: save + update
 * ------------------------------------------------------------------ */
async function saveAttendance() {
  const newAttendance = buildPayload();

  await createRecord(newAttendance, (err, data) => {
    if (err) return createNotification('attendanceAlert', err.message, 'error');
    createNotification('attendanceAlert', data.message, 'success');
    loadCurrentAttendance();
    loadAttendanceHistory();
  });
}

async function updateAttendance(id, newRecord) {
  await updateStudentRecord(id, newRecord, (err, data) => {
    if (err) return createNotification('attendanceAlert', err.message, 'error');
    createNotification('attendanceAlert', data.message, 'success');
    loadCurrentAttendance();
    loadAttendanceHistory();
  });
}

/* ------------------------------------------------------------------ *
 *  Teacher: read the latest record into the roster (read-only)
 * ------------------------------------------------------------------ */
async function loadCurrentAttendance() {
  if (CURRENT_USER_ROLE !== 'teacher') return;

  const attendanceRecordSheet = document.querySelector('#attendanceRosterBody');
  let studentCount = 1;

  const teacher = await getMyDetails(CURRENT_USER_ID, (err) => {
    if (err) createNotification('attendanceAlert', err.message, 'error');
  });
  const data = await getCurrentAttendance(teacher.arm_id);

  attendanceRecordSheet.innerHTML = '';

  if (!data || data.length === 0) {
    attendanceRecordSheet.innerHTML = `
      <tr><td colspan="4">
        <div class="empty-state">Attendance not taken yet.</div>
      </td></tr>`;
    return;
  }

  const latest = data[0];
  document
    .querySelector('#attendanceRosterTable')
    .setAttribute('data-attendance-id', latest.attendance_id);

  latest.student_record.forEach(student => {
    const rowIndex = studentCount++;
    const record = document.createElement('tr');
    const count = document.createElement('td');
    const admissionNo = document.createElement('td');
    const studentName = document.createElement('td');

    count.textContent = rowIndex;
    admissionNo.textContent = student.student_id;
    studentName.textContent = `${student.lName} ${student.fName} ${student.mName || ''}`.trim();

    record.append(count, admissionNo, studentName, statusCell(rowIndex, student.status, true));
    attendanceRecordSheet.appendChild(record);
  });
}

/* ------------------------------------------------------------------ *
 *  Look-up for a specific day (shared: admin + teacher)
 * ------------------------------------------------------------------ */
function getLookUpData() {
  const date = document.querySelector('#lookupDate').value;

  if (CURRENT_USER_ROLE === 'admin') {
    return {
      classDomain: document.querySelector('#lookupClassDomain').value,
      classGroup: document.querySelector('#lookupClassGroup').value,
      classArm: document.querySelector('#lookupClassArm').value,
      date,
    };
  }

  // Teacher: send the ids, not the labels
  return { classDomain: domain_id, classGroup: group_id, classArm: arm_id, date };
}

function showEmptyLookup(message) {
  document.querySelector('#dailyLookupBody').innerHTML = `
    <tr><td colspan="3">
      <div class="empty-state">${message}</div>
    </td></tr>`;
}

function clearSummary() {
  ['#summaryTotal', '#summaryPresent', '#summaryAbsent', '#summaryPercent']
    .forEach(sel => document.querySelector(sel).textContent = '—');
}

function displayValues(records) {
  let totalStudents = 0;
  let totalPresent = 0;

  records.forEach(rec => {
    totalStudents += rec.student_record.length;
    rec.student_record.forEach(s => { if (s.status === 'present') totalPresent++; });
  });

  const totalAbsent = totalStudents - totalPresent;
  const percent = totalStudents === 0 ? 0 : Math.round((totalPresent / totalStudents) * 100);

  document.querySelector('#summaryTotal').textContent = totalStudents;
  document.querySelector('#summaryPresent').textContent = totalPresent;
  document.querySelector('#summaryAbsent').textContent = totalAbsent;
  document.querySelector('#summaryPercent').textContent = percent + '%';
}

function renderLookupRows(students) {
  const body = document.querySelector('#dailyLookupBody');
  body.innerHTML = '';

  students.forEach(student => {
    const record = document.createElement('tr');
    const admissionNo = document.createElement('td');
    const studentName = document.createElement('td');
    const attendanceStatus = document.createElement('td');

    admissionNo.textContent = student.student_id;
    studentName.textContent = `${student.lName} ${student.fName} ${student.mName || ''}`.trim();
    attendanceStatus.textContent = student.status;

    record.append(admissionNo, studentName, attendanceStatus);
    body.appendChild(record);
  });
}

async function getAttendance() {
  const lookUp = getLookUpData();
  document.querySelector('#dailyLookupBody').innerHTML = '';

  if (!lookUp.date) {
    showEmptyLookup('Please pick a date.');
    clearSummary();
    return;
  }

  try {
    if (CURRENT_USER_ROLE === 'admin') {
      if (!lookUp.classArm) {
        showEmptyLookup('Please select a class and date.');
        clearSummary();
        return;
      }
      const all = await getAllAttendanceClass(lookUp.classArm, (err) => { if (err) throw err; });
      const matching = (all || []).filter(a => a.date_taken === lookUp.date);
      const students = matching.flatMap(a => a.student_record);

      if (students.length === 0) {
        showEmptyLookup('No attendance recorded for this class on this date.');
        clearSummary();
        return;
      }

      displayValues(matching);
      renderLookupRows(students);
    } else {
      const records = await getClassAttendanceTeacher(lookUp.date);
      if (!records || records.length === 0) {
        showEmptyLookup('You have not recorded attendance for this date.');
        clearSummary();
        return;
      }
      displayValues(records);
      renderLookupRows(records[0].student_record);
    }
  } catch (err) {
    showEmptyLookup(err.message || 'Failed to load attendance.');
    clearSummary();
  }
}

/* ------------------------------------------------------------------ *
 *  Teacher: click handler (unchanged shape, only ids/reads fixed)
 * ------------------------------------------------------------------ */
if (CURRENT_USER_ROLE === 'teacher') {
  loadClassData();

  document.body.addEventListener('click', async (event) => {
    if (event.target.tagName !== 'BUTTON') return;

    if (event.target.id === 'loadClassListBtn') await loadStudentList();
    if (event.target.id === 'saveAttendanceBtn') await saveAttendance();
    if (event.target.id === 'lookupDayBtn') await getAttendance();

    if (event.target.id === 'updateCurrentAttendance') {
      await loadStudentList();

      const saveUpdateBtn = document.createElement('button');
      saveUpdateBtn.setAttribute('id', 'saveUpdate');
      saveUpdateBtn.textContent = 'Save update';
      saveUpdateBtn.setAttribute('class', 'btn btn-primary');

      document.querySelectorAll('.form-actions')[1].appendChild(saveUpdateBtn);
      event.target.style.display = 'none';
    }

    if (event.target.id === 'saveUpdate') {
      const table = document.querySelector('#attendanceRosterTable');
      const id = table.getAttribute('data-attendance-id');

      if (!id) {
        createNotification('attendanceAlert', 'No attendance record to update — save one first.', 'error');
        return;
      }
      const { form_teacher, attendance_record } = buildPayload()

      await updateAttendance(id, { form_teacher, attendance_record });

      event.target.remove();
      document.querySelector('#updateCurrentAttendance').style.display = '';
    }
  });
}

/* ------------------------------------------------------------------ *
 *  Full history (shared by admin + teacher)
 * ------------------------------------------------------------------ */
let historyCache = []; // flat rows used by search + filters

// one request per ward, the backend only answers for the guardian's own wards
async function getWardHistory() {
  const fetchList = (path) => get(path, (err, res) => { if (err) throw err; return res.data; });
  const wards = await fetchList('/student/guardian/ward');
  const lists = await Promise.all(wards.map(w => fetchList(`/attendance/guardian/ward?id=${w.student_id}`)));

  return lists.flat()
    .filter(att => att.student_record)
    .map(att => ({ ...att, student_record: [att.student_record] }));
}

function lookUpWardDay() {
  const date = document.querySelector('#lookupDate').value;
  const rows = historyCache.filter(r => r.date === date);

  if (rows.length === 0) return showEmptyLookup(date ? 'No record for that day.' : 'Please pick a date.');

  renderLookupRows(rows.map(r => ({ student_id: r.admissionNo, lName: r.studentName, fName: '', status: r.status })));
}

function flattenHistory(records) {
  const rows = [];
  (records || []).forEach(att => {
    const className = [att.group_name, att.arm_name].filter(Boolean).join(' ');
    (att.student_record || []).forEach(s => {
      rows.push({
        date: att.date_taken,
        className,
        admissionNo: s.student_id,
        studentName: `${s.lName} ${s.fName} ${s.mName || ''}`.trim(),
        status: s.status,
        // raw class parts kept for filtering (not for display)
        domainName: att.domain_name || '',
        groupName: att.group_name || '',
        armName: att.arm_name || '',
      });
    });
  });
  return rows;
}

function renderHistory(rows) {
  const tableBody = document.querySelector('#attendanceHistoryBody');
  tableBody.innerHTML = '';

  if (rows.length === 0) {
    tableBody.innerHTML = `
      <tr><td colspan="5">
        <div class="empty-state">No attendance recorded yet.</div>
      </td></tr>`;
    return;
  }

  rows.forEach(r => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.date}</td>
      <td>${r.className}</td>
      <td>${r.admissionNo}</td>
      <td>${r.studentName}</td>
      <td>${r.status}</td>`;
    tableBody.appendChild(tr);
  });
}

function loadAttendanceHistory() {
  async function loadHistory(role) {
    try {
      if (role === 'teacher') {
        const teacher = await getMyDetails(CURRENT_USER_ID, (err) => { if (err) throw err; });
        const data = await getAllAttendanceTeacher(teacher.arm_id, (err) => { if (err) throw err; });
        historyCache = flattenHistory(data);
      } else if (role === 'guardian') {
        historyCache = flattenHistory(await getWardHistory());
      } else {
        const data = await getAllAttendance((err) => { if (err) throw err; });
        historyCache = flattenHistory(data);
      }
    } catch (err) {
      createNotification('attendanceAlert', err.message, 'error');
      historyCache = [];
    }

    populateHistoryClassFilters();
    applyHistoryFilters();
  }

  loadHistory(CURRENT_USER_ROLE);
}

/* ------------------------------------------------------------------ *
 *  Populate the three class <select>s from the loaded history
 * ------------------------------------------------------------------ */
function populateHistoryClassFilters() {
  const map = {
    '#historyClassFilterDomain': 'domainName',
    '#historyClassFilterGroup': 'groupName',
    '#historyClassFilterArm': 'armName',
  };

  Object.entries(map).forEach(([sel, key]) => {
    const el = document.querySelector(sel);
    if (!el) return;

    const current = el.value;
    const values = [...new Set(historyCache.map(r => r[key]).filter(Boolean))].sort();

    // keep the "All classes" option, rebuild the rest
    el.innerHTML = '<option value="">All classes</option>';
    values.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      el.appendChild(opt);
    });

    if (values.includes(current)) el.value = current;
  });
}

/* ------------------------------------------------------------------ *
 *  Search + date + class filters — combined into one pass
 * ------------------------------------------------------------------ */
function applyHistoryFilters() {
  const query = document.querySelector('#attendanceHistorySearch').value.toLowerCase().trim();
  const dateFilter = document.querySelector('#historyDateFilter').value;
  const domainFilter = document.querySelector('#historyClassFilterDomain')?.value || '';
  const groupFilter = document.querySelector('#historyClassFilterGroup')?.value || '';
  const armFilter = document.querySelector('#historyClassFilterArm')?.value || '';

  const filtered = historyCache.filter(r => {
    if (query) {
      const hay = `${r.admissionNo} ${r.studentName}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (dateFilter && r.date !== dateFilter) return false;
    if (domainFilter && r.domainName !== domainFilter) return false;
    if (groupFilter && r.groupName !== groupFilter) return false;
    if (armFilter && r.armName !== armFilter) return false;
    return true;
  });

  renderHistory(filtered);
}

function searchRecord() {
  document
    .querySelector('#attendanceHistorySearch')
    .addEventListener('input', applyHistoryFilters);
}

function filterRecord() {
  document
    .querySelector('#historyDateFilter')
    .addEventListener('input', applyHistoryFilters);

  ['#historyClassFilterDomain', '#historyClassFilterGroup', '#historyClassFilterArm']
    .forEach(sel => {
      const el = document.querySelector(sel);
      if (el) el.addEventListener('change', applyHistoryFilters);
    });
}

/* ------------------------------------------------------------------ *
 *  Bootstrap
 * ------------------------------------------------------------------ */
renderHTML();
if (CURRENT_USER_ROLE !== 'guardian') loadCurrentAttendance();
loadAttendanceHistory();
searchRecord();
filterRecord();