import { createStudent, getAllStudents, getStudent, removeStudent, updateStudent } from "./services/admin_services/student.service.js";
import { createNotification, loadClass } from "./utils.js";
import { openDialog, selectClass, readValues, classFields, genders } from "./dialog.js";

async function saveStudent() {

    const newData = getStudentData();

    await createStudent(newData.getData(), async (err, data) => {

        if (err) return createNotification('studentsAlert', err.message, 'error');

        newData.clearInput();

        await Promise.all([
            loadClass('classDomain', 'classGroup', 'classArm'),
            renderStudentList()
        ]);

        createNotification('studentsAlert', data.message, 'success');
    });
}

async function updateData(id, update) {

    await updateStudent(id, update, async (err, data) => {

        if (err) {

            return createNotification('dialogAlert', err.message, 'error');
        }

        document.querySelector('.box_overlay').remove();

        await Promise.all([
            loadClass('classDomain', 'classGroup', 'classArm'),
            renderStudentList()
        ]);

        createNotification('studentsAlert', data.message, 'success');
    })
}

async function deleteData(id) {

    await removeStudent(id, async (err, data) => {

        if (err) return createNotification('studentsAlert', err.message, 'error');

        await Promise.all([
            loadClass('classDomain', 'classGroup', 'classArm'),
            renderStudentList()
        ]);

        createNotification('studentsAlert', data.message, 'success');
    })
}

async function renderStudentList() {
    const studentTableBody = document.querySelector('#studentsTableBody');

    const data = await getAllStudents((err) => {

        createNotification('studentsAlert', err.message, 'error');
        throw err;
    });

    if (data.length === 0) {
        studentTableBody.innerHTML = `
         <tr>
            <td colspan="8">
               <div class="empty-state">No students added yet.</div>
            </td>
         </tr>
      `;
        return;
    }

    const rows = document.createDocumentFragment();

    for (let record of data) {
        const { student_data, guardian_data } = record

        const row = document.createElement('tr');

        const admissionNo = document.createElement('td');
        const studentName = document.createElement('td');
        const studentClass = document.createElement('td');
        const studentContact = document.createElement('td');
        const studentGender = document.createElement('td');
        const guardianName = document.createElement('td');
        const guardianContact = document.createElement('td');
        const actions = document.createElement('td');

        admissionNo.textContent = student_data.student_id;
        studentName.textContent = `${student_data.student_full_name}`;
        studentClass.textContent = `${student_data.class_group} ${student_data.class_arm}`;
        studentContact.textContent = student_data.student_phone;
        studentGender.textContent = student_data.student_gender;
        guardianName.textContent = `${guardian_data.guardian_full_name}`;
        guardianContact.textContent = guardian_data.guardian_phone;
        actions.innerHTML = `
            <button type="button" id="${student_data.student_id}" class="btn btn-primary btn-sm">Edit</button>
            <button type="button" id="${student_data.student_id}" class="btn btn-primary btn-sm">Delete</button>
            <button type="button" id="${student_data.student_id}" class="btn btn-primary btn-sm">Download data</button>
        `;

        row.appendChild(admissionNo);
        row.appendChild(studentName);
        row.appendChild(studentClass);
        row.appendChild(studentGender);
        row.appendChild(studentContact);
        row.appendChild(guardianName);
        row.appendChild(guardianContact);
        row.appendChild(actions);

        rows.appendChild(row);
    }

    studentTableBody.replaceChildren(rows);
}

function getStudentData() {

    const firstName = document.querySelector('#firstName');
    const lName = document.querySelector('#lastName');
    const middleName = document.querySelector('#middleName');
    const dob = document.querySelector('#dob');
    const studentPhone = document.querySelector('#studentPhone');
    const studentEmail = document.querySelector('#studentEmail');
    const studentAddress = document.querySelector('#studentAddress');
    const classDomain = document.querySelector('#classDomain');
    const classGroup = document.querySelector('#classGroup');
    const classArm = document.querySelector('#classArm');
    const gender = document.querySelector('#gender');
    const guardianFirstName = document.querySelector('#guardianFirstName');
    const guardianLastName = document.querySelector('#guardianLastName');
    const guardianMiddleName = document.querySelector('#guardianMiddleName');
    const guardianGender = document.querySelector('#guardianGender');
    const guardianPhone = document.querySelector('#guardianPhone');
    const guardianDOB = document.querySelector('#guardianDob');
    const guardianEmail = document.querySelector('#guardianEmail');
    const guardianAddress = document.querySelector('#guardianAddress');
    const guardianAltcontact = document.querySelector('#guardianAltContact');
    const guardianRelationship = document.querySelector('#relationship');

    function getData() {

        let data = {
            student_data: {
                fName: firstName.value.trim(),
                lName: lName.value.trim(),
                dob: dob.value,
                gender: gender.value.charAt(0).toUpperCase(),
                phone: studentPhone.value.trim(),
                class_domain: classDomain.value,
                class_group: classGroup.value,
                class_arm: classArm.value,
                address: studentAddress.value.trim()
            },
            guardian_data: {
                fName: guardianFirstName.value.trim(),
                lName: guardianLastName.value.trim(),
                dob: guardianDOB.value,
                gender: guardianGender.value.charAt(0).toUpperCase(),
                phone: guardianPhone.value.trim(),
                relationship: guardianRelationship.value.trim(),
                address: guardianAddress.value.trim()
            }
        }

        if (middleName.value.trim() || guardianMiddleName.value.trim()) {
            middleName.value ? data.student_data = { ...data.student_data, mName: middleName.value.trim() } : data.student_data;
            guardianMiddleName.value ? data.guardian_data = { ...data.guardian_data, mName: guardianMiddleName.value.trim() } : data.guardian_data;
        }

        if (studentEmail.value.trim() || guardianEmail.value.trim()) {
            studentEmail.value ? data.student_data = { ...data.student_data, email: studentEmail.value.trim() } : data.student_data;
            guardianEmail.value ? data.guardian_data = { ...data.guardian_data, email: guardianEmail.value.trim() } : data.guardian_data;
        }

        if (guardianAltcontact.value.trim()) {
            guardianAltcontact.value ? data.guardian_data = { ...data.guardian_data, alt_contact: guardianAltcontact.value.trim() } : data.guardian_data;
        }

        return data
    }

    function clearInput() {
        firstName.value = '';
        lName.value = '';
        middleName.value = '';
        dob.value = '';
        studentEmail.value = '';
        studentPhone.value = '';
        studentAddress.value = '';
        gender.value = '';
        classGroup.value = '';
        classDomain.value = '';
        classArm.value = '';
        guardianFirstName.value = '';
        guardianLastName.value = '';
        guardianMiddleName.value = '';
        guardianEmail.value = '';
        guardianPhone.value = '';
        guardianGender.value = '';
        guardianAltcontact.value = '';
        guardianAddress.value = '';
        guardianRelationship.value = '';

    }

    return { getData, clearInput };
}

function setEventListeners() {

    document.body.addEventListener('click', async (event) => {

        const box = document.querySelector('.box_overlay');

        if (event.target.tagName !== 'BUTTON') return;

        if (event.target.textContent.trim().toLowerCase() === 'save student') {

            await saveStudent();
        }

        if (event.target.textContent.toLowerCase() === 'delete') {

            await deleteData(event.target.id);
        }

        if (event.target.textContent.toLowerCase() === 'edit') {

            const students = await getAllStudents((err) => createNotification('studentsAlert', err.message, 'error'));
            const record = students.find(r => r.student_data.student_id === event.target.id);

            updateDialogueBox(record);
            document.querySelector('#update_box').className = event.target.id;
            await selectClass(record.student_data.domain_id, record.student_data.group_id, record.student_data.arm_id);
        }

        if (event.target.textContent.toLowerCase() === 'download data') {

            getStudentDetails(event.target.id)
        }
        if (event.target.id.toLowerCase() === 'update') {

            const updates = getUpdates();
            await updateData(event.target.parentElement.parentElement.className, updates)
        }

        if (event.target.id.toLowerCase() === 'abort') {

            document.body.removeChild(box)
        }
    })
}

async function getStudentDetails(student_id) {

    window.location.href = new URL(`http:127.0.0.1:5000/api/student/${student_id}`);
}
const personFields = ['fName', 'lName', 'mName', 'gender', 'dob', 'email', 'phone', 'address'];

function updateDialogueBox({ student_data: s, guardian_data: g }) {

    const person = (prefix, p) => [
        { name: `${prefix}fName`, label: 'First name', value: p.fName },
        { name: `${prefix}lName`, label: 'Last name', value: p.lName },
        { name: `${prefix}mName`, label: 'Middle name', value: p.mName },
        { name: `${prefix}gender`, label: 'Gender', value: p.gender, options: genders },
        { name: `${prefix}dob`, label: 'Date of birth', type: 'date', value: p.dob },
        { name: `${prefix}email`, label: 'Email', type: 'email', value: p.email },
        { name: `${prefix}phone`, label: 'Phone (234...)', type: 'tel', value: p.phone },
        { name: `${prefix}address`, label: 'Contact address', value: p.address }
    ];
    const relations = ['father', 'mother', 'uncle', 'aunt', 'sibling', 'grandparent', 'other'];

    openDialog([
        { title: 'Student' },
        ...person('n_', {
            fName: s.fName, lName: s.lName, mName: s.mName, gender: s.student_gender,
            dob: s.student_dob, email: s.student_email, phone: s.student_phone, address: s.student_home_address
        }),
        ...classFields,
        { title: 'Guardian' },
        ...person('n_guardian_', {
            fName: s.g_fName, lName: s.g_lName, mName: s.g_mName, gender: g?.guardian_gender,
            dob: g?.guardian_dob, email: g?.guardian_email, phone: g?.guardian_phone, address: g?.guardian_home_address
        }),
        { name: 'n_guardian_relationship', label: 'Relationship', value: g?.guardian_relationship, options: relations.map(r => [r, r]) },
        { name: 'n_guardian_alt_contact', label: 'Alternate contact', type: 'tel', value: g?.guardian_alt_contact }
    ], 'Update student');
}

function getUpdates() {

    return {
        student_data: readValues([...personFields, 'class_domain', 'class_group', 'class_arm']),
        guardian_data: readValues([...personFields, 'relationship', 'alt_contact'], 'n_guardian_')
    };
}

function initStudentSearch() {
    const searchInput = document.querySelector('#studentSearch');

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase().trim();
        const rows = document.querySelectorAll('#studentsTableBody tr');

        rows.forEach(row => {
            const cells = row.children;
            if (cells.length < 2) return;

            const admissionNo = cells[0].textContent.toLowerCase();
            const studentName = cells[1].textContent.toLowerCase();

            row.style.display = (admissionNo.includes(query) || studentName.includes(query)) ? '' : 'none';
        });
    });
}

loadClass('classDomain', 'classGroup', 'classArm');
renderStudentList();
setEventListeners();
initStudentSearch();