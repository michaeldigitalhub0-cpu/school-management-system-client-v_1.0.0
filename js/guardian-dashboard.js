import { getClassDetails, getRecentAnnouncements, getWards, getWardsAttendance, getWardsTimetable } from "./services/guardian_services/dashboard.service.js";

const { data } = await getWards((err) => { throw err });

async function loadWards() {

    const wardCards = document.querySelector('#wardCards');

    document.querySelector('#wardCards').innerHTML = data.map(record => `
        <button type="button" class="ward-card" role="radio" aria-checked="true"
          data-student-id="${record.student_id}">
          <span class="ward-card__avatar" aria-hidden="true">${getNameAbbr(record.student_full_name)}</span>
          <span class="ward-card__text">
            <span class="ward-card__name">${record.student_full_name}</span>
            <span class="ward-card__class">${record.class_group} . ${record.class_arm}</span>
          </span>
        </button>
    `).join('');

    wardCards.children[0].classList.add('is-selected');
}
function getNameAbbr(fullName) {

    const names = fullName.split(' ');
    return names[1].charAt(0) + names[0].charAt(0);
}

function displayWardDetails(matchedWard) {

    document.querySelector('#profileAvatar').textContent = getNameAbbr(matchedWard.student_full_name);
    document.querySelector('#profileName').textContent = matchedWard.student_full_name;
    document.querySelector('#profileAdmNo').textContent = matchedWard.student_id;
    document.querySelector('#profileDomain').textContent = matchedWard.class_domain.toUpperCase();
    document.querySelector('#profileGroup').textContent = matchedWard.class_group;
    document.querySelector('#profileArm').textContent = matchedWard.class_arm;
}

async function displayStats(matchedWard) {

    const attendanceCard = document.querySelector('#attendanceCard');
    const statPresent = document.querySelector('#statPresent');
    const statAbsent = document.querySelector('#statAbsent');
    const classStat = document.querySelector('#statClassSize');

    const wardAtt = await getWardsAttendance((err => { throw err }), matchedWard.student_id);

    const classDetails = await getClassDetails((err) => { throw err }, matchedWard.student_id);

    let daysAbsent = 0, daysPresent = 0, totalDays = 0, percentage = 0;

    wardAtt.forEach(record => {

        record.student_record.status === 'present' ? daysPresent++ : daysAbsent++;
        totalDays++;
    });

    percentage = daysPresent === 0 ? 0 : Math.floor((daysPresent / totalDays) * 100);

    attendanceCard.innerHTML = `
        <div class="stat-card__value" id="statAttendance">${percentage}%</div>
          <div class="stat-card__label">Attendance this term</div>
          <div class="meter" role="progressbar" aria-label="Attendance this term" aria-valuemin="0" aria-valuemax="100"
            aria-valuenow="${percentage}">
            <span class="meter__fill" id="attendanceBar" style="width: ${percentage}%"></span>
        </div>
    `;

    statPresent.textContent = daysPresent;
    statAbsent.textContent = daysAbsent;

    classStat.textContent = classDetails.total_students
}

function selectWard(wardID) {

    const matchedWard = data.find(record => record.student_id === wardID);

    displayWardDetails(matchedWard);
    displayStats(matchedWard);
    loadTimeTable(matchedWard.student_id);
    loadFormTeacherDetails(matchedWard.student_id);
    loadRecentAnnouncements()
}

async function loadTimeTable(student_id) {

    const data = await getWardsTimetable((err) => { throw err }, student_id)

    const timetable = document.querySelector('#timetableList');

    timetable.innerHTML = '';
    if (data.length === 0) {

        timetable.innerHTML = `
            <li class="empty-state">
                <span class="period__subject">No time table yet</span>
            </li>
        `
    }

    data.forEach(record => {

        timetable.innerHTML += `
            <li class="period">
                <span class="period__no">${record.time_allocated}</span>
                <span class="period__subject">${record.subject_name}</span>
                <span class="period__teacher">${record.teacher_fName || ''} ${record.teacher_lName || ''}</span>
            </li>
        `
    });

    const day = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Africa/Lagos',
        dateStyle: 'full'
    }).format(new Date()).toWellFormed();

    document.querySelector('#timetableDate').innerHTML = `${day}`;
}

async function loadFormTeacherDetails(student_id) {

    const data = await getClassDetails((err) => { throw err }, student_id);

    const fullName = document.querySelector('#teacherName');
    const phone = document.querySelector('#teacherPhone');
    const email = document.querySelector('#teacherEmail');


    fullName.textContent = data.form_teacher;

    if (!data.email) {

        email.parentElement.style.display = 'none';
    } else {

        email.textContent = data.email;
        email.setAttribute('href', `mailto:${data.email}`);
        email.parentElement.style.display = 'block';
    }

    phone.textContent = `+${data.phone}`;
    phone.setAttribute('href', `tel:+${data.phone}`);

}

async function loadRecentAnnouncements() {

    const data = await getRecentAnnouncements((err) => { throw err });

    const announcementList = document.querySelector('#announcementList');

    announcementList.innerHTML = '';
    data.forEach(record => {

        announcementList.innerHTML += `
            <article class="announcement">
                <div class="announcement__top">
                  <h4 class="announcement__title">${record.title}</h4>
                  <time class="announcement__date" datetime="${record.date_posted}">${(new Date(record.date_posted)).toDateString()}</time>
                </div>
                <p class="announcement__body">${record.body}</p>
                <div class="announcement__by">${record.posted_by} - ${record.user_role}</div>
            </article>
        `
    })
}

(function () {

    const wardCards = document.querySelector('#wardCards')
    let selectedId = null;

    wardCards.addEventListener('click', (e) => {
        const card = e.target.closest('.ward-card');
        if (!card || !wardCards.contains(card)) return;

        selectedId = card.dataset.studentId;

        wardCards.querySelectorAll('.ward-card').forEach((c) => {
            const on = c.dataset.studentId === selectedId;
            c.setAttribute('aria-checked', String(on));
            c.classList.toggle('is-selected', on);
            c.tabIndex = on ? 0 : -1;
            selectWard(selectedId)
        });
    });
})();
loadWards();
selectWard(data[0].student_id);