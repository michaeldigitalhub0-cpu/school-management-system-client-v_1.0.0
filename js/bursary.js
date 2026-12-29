import { createTeacher, getAllTeachers, removeTeacher, updateTeacher } from "./services/admin_services/staff.service.js";
import { createNotification, loadClass, loadSubject } from "./utils.js";

async function saveBursar() {
    const newData = getBursarData();

    await createTeacher(newData.getData(), async (err, data) => {

        if (err) return createNotification('teachersAlert', err.message, 'error');

        newData.clearInput();

        await Promise.all([
            loadClass('class_domain', 'class_group', 'class_arm'),
            loadSubject('subjectDivision', 'availableSubjects'),
            renderTeacherRecord()
        ]);

        createNotification('teachersAlert', data.message, 'success');
        await renderTeacherRecord()
    })

}

async function renderTeacherRecord() {
    const teacherTable = document.querySelector('#teachersTableBody');

    const data = await getAllTeachers((err) => {

        createNotification('teachersAlert', err.message, 'error');
        throw err
    });

    if (data.length === 0) {
        teacherTable.innerHTML = `
         <tr>
            <td colspan="8">
               <div class="empty-state">No teachers added yet.</div>
            </td>
         </tr>
      `;
        return;
    }
    console.log(data);
    const rows = document.createDocumentFragment();
    for (let record of data) {

        const row = document.createElement('tr');

        const staffID = document.createElement('td');
        const teacherName = document.createElement('td');
        const teacherGender = document.createElement('td');
        const subjectTaught = document.createElement('td');
        const teacherClass = document.createElement('td');
        const teacherEmail = document.createElement('td');
        const teacherPhone = document.createElement('td');
        const actions = document.createElement('td');

        staffID.textContent = record.staff_id;
        teacherName.textContent = `${record.lName} ${record.fName} ${record.mName || ''}`;
        teacherGender.textContent = record.gender;
        subjectTaught.textContent = record.subject_name;
        teacherClass.textContent = `${record.group_name || ''} ${record.arm_name || ''}`.trim() || 'unassigned';
        teacherEmail.textContent = record.email || '-';
        teacherPhone.textContent = record.phone;
        actions.innerHTML = `
            <button type="button" id="${record.staff_id}" class="btn btn-primary btn-sm">Edit</button>
            <button type="button" id="${record.staff_id}" class="btn btn-primary btn-sm">Delete</button>
            <button type="button" id="${record.staff_id}" class="btn btn-primary btn-sm">Download data</button>
         `;

        row.appendChild(staffID);
        row.appendChild(teacherName);
        row.appendChild(teacherGender);
        row.appendChild(subjectTaught);
        row.appendChild(teacherClass);
        row.appendChild(teacherEmail);
        row.appendChild(teacherPhone);
        row.appendChild(actions);

        rows.appendChild(row);
    }

    teacherTable.replaceChildren(rows);
}

async function updateData(id, update) {

    await updateTeacher(id, update, async (err, data) => {

        if (err) {

            createNotification('teachersAlert', err.message, 'error');
            throw err;
        }

        await Promise.all([
            loadSubject('subjectDivision', 'availableSubjects'),
            loadClass('class_domain', 'class_group', 'class_arm'),
            renderTeacherRecord()
        ]);

        createNotification('teachersAlert', data.message, 'success');
    })
}

async function deleteData(id) {

    await removeTeacher(id, async (err, data) => {

        if (err) return createNotification('teachersAlert', err.message, 'error');

        await Promise.all([
            loadClass('class_domain', 'class_group', 'class_arm'),
            loadSubject('subjectDivision', 'availableSubjects'),
            renderTeacherRecord()
        ]);

        createNotification('teachersAlert', data.message, 'success');
    })

}

function getBursarData() {
    const firstName = document.querySelector('#firstName');
    const lastName = document.querySelector('#lastName');
    const middleName = document.querySelector('#middleName');
    const gender = document.querySelector('#gender');
    const dob = document.querySelector('#dob');
    const email = document.querySelector('#email');
    const phone = document.querySelector('#phone');
    const address = document.querySelector('#address');

    function getData() {

        let data = {
            fName: firstName.value.trim(),
            lName: lastName.value.trim(),
            dob: dob.value,
            gender: gender.value,
            phone: phone.value.trim(),
            address: address.value,
        }

        if (middleName.value.trim()) {
            data = { ...data, mName: middleName.value.trim() };
        }

        if (email.value.trim()) {
            data = { ...data, email: email.value.trim() };
        }
        return data;
    }

    function clearInput() {
        firstName.value = '';
        lastName.value = '';
        middleName.value = '';
        dob.value = '';
        gender.value = '';
        email.value = '';
        phone.value = '';
    }

    return { getData, clearInput };
}

function updateDialogueBox() {
    const overlay = document.createElement('div');
    overlay.className = 'box_overlay';
    const box = document.createElement('div');
    box.id = 'update_box';
    const html = `
        <div class="field">
            <label for="n_fName">First name</label>
            <input type="text" name="n_fName" id="n_fName">
        </div>
        <div class="field">
            <label for="n_lName">Last name</label>
            <input type="text" name="n_lName" id="n_lName">
        </div>
        <div class="field">
            <label for="n_mName">Middle name</label>
            <input type="text" name="n_mName" id="n_mName">
        </div>
        <div class="field">
            <label for="n_contact">Contact</label>
            <input type="text" name="n_contact" id="n_contact">
        </div>
        <div class="field">
            <label for="n_dob">Date of birth</label>
            <input type="date" name="n_dob" id="n_dob">
        </div>
        <div class="field">
            <select name="n_gender" id="n_gender">
                <option value="" selected disabled>Select gender</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
            </select>
        </div>
        <div class="form-actions">
            <button type="submit" class="btn btn-primary" id="update">
              Update teacher data
            </button>
            <button type="submit" class="btn btn-secondary" id="abort">
              Abort
            </button>
        </div>
    `;
    box.innerHTML = html;
    overlay.appendChild(box);
    document.body.appendChild(overlay);
}

function getUpdateData() {
    const fName = document.querySelector('#n_fName');
    const lName = document.querySelector('#n_lName');
    const mName = document.querySelector('#n_mName');
    const class_domain = document.querySelector('#n_class_domain');
    const class_group = document.querySelector('#n_class_group');
    const class_arm = document.querySelector('#n_class_arm');
    const contact = document.querySelector('#n_contact');
    const dob = document.querySelector('#n_dob');
    const gender = document.querySelector('#n_gender');
    const n_subject = document.querySelector('#n_availableSubjects');

    return {
        fName: fName.value.trim(),
        lName: lName.value.trim(),
        mName: mName.value.trim(),
        class_domain: class_domain.value,
        class_group: class_group.value,
        class_arm: class_arm.value,
        contact: contact.value.trim(),
        dob: dob.value,
        gender: gender.value.charAt(0).toUpperCase(),
        subject_id: n_subject.value
    }
}

function setEventListener() {

    document.querySelector('body').addEventListener('click', async (event) => {

        const box = document.querySelector('.box_overlay');

        if (event.target.tagName !== 'BUTTON') return;

        if (event.target.textContent === 'Download data') {

            window.location.href = `http://127.0.0.1:5000/api/teacher/${event.target.id}`
        }
        if (event.target.textContent === 'Delete') {

            await deleteData(event.target.id);
        }
        if (event.target.textContent === 'Edit') {

            const row = event.target.parentElement.parentElement;

            updateDialogueBox();

            document.querySelector('#update_box').className = event.target.id;
            await Promise.all([
                loadClass('n_class_domain', 'n_class_group', 'n_class_arm'),
                loadSubject('n_subjectDivision', 'n_availableSubjects')
            ]);

            const names = row.children[1].textContent.split(' ');
            document.querySelector('#n_fName').value = names[1];
            document.querySelector('#n_lName').value = names[0];
            document.querySelector('#n_mName').value = names[2];
            document.querySelector('#n_contact').value = row.children[5].textContent;

            row.children[2].textContent === 'M'
                ? (document.querySelector('#n_gender').children[1].selected = true)
                : document.querySelector('#n_gender').children[2].selected = true;

        }

        if (event.target.id.toLowerCase() === 'update') {

            const update = getUpdateData();

            await updateData(event.target.parentElement.parentElement.className, update);

            document.body.removeChild(box);
        }

        if (event.target.id.toLowerCase() === 'abort') {

            document.body.removeChild(box)
        }
    });
}

function initBursarSearch() {
    const searchInput = document.querySelector('#teacherSearch');

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase().trim();
        const rows = document.querySelectorAll('#teachersTableBody tr');

        rows.forEach(row => {
            const cells = row.children;
            if (cells.length < 2) return;

            const staffID = cells[0].textContent.toLowerCase();
            const fullName = cells[1].textContent.toLowerCase();

            row.style.display = (staffID.includes(query) || fullName.includes(query)) ? '' : 'none';
        });
    });
}

document.querySelector('#teacherForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    await saveTeacher();
});

loadClass('class_domain', 'class_group', 'class_arm');
loadSubject('subjectDivision', 'availableSubjects');
renderTeacherRecord();
setEventListener();
initTeacherSearch();