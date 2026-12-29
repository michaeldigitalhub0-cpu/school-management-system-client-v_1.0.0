import { get } from "./database/db.js";

const getList = (path) => get(path, (err, res) => err ? [] : res.data);
const ward = document.querySelector('#ward');

function renderRows(id, rows) {

    document.querySelector(`#${id}`).replaceChildren(...rows.map(cells => {
        const row = document.createElement('tr');
        cells.forEach(value => row.insertCell().textContent = value);
        return row;
    }));
}

async function renderWard() {

    const [attendance, grades] = await Promise.all([getList(`/attendance/guardian/ward?id=${ward.value}`), getList('/grade/all')]);

    renderRows('attendanceRows', attendance.filter(a => a.student_record).map(a => [a.date_taken, a.student_record.status]));
    renderRows('gradeRows', grades.filter(g => g.student_id === ward.value)
        .map(g => [g.subject_name, g.school_session, g.term, g.firstCA, g.secondCA, g.exam, g.total]));
}

(await getList('/student/guardian/ward')).forEach(w => ward.add(new Option(w.student_full_name, w.student_id)));
ward.onchange = renderWard;
if (ward.value) renderWard();
