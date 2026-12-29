import { createTeacher, getAllTeachers, removeTeacher, updateTeacher } from "./services/admin_services/staff.service.js";
import { createNotification, loadClass, loadSubject } from "./utils.js";
import { openDialog, selectClass, readValues, classFields, genders } from "./dialog.js";

async function saveTeacher() {
   const newData = getTeacherData();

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

         return createNotification('dialogAlert', err.message, 'error');
      }

      document.querySelector('.box_overlay').remove();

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

function getTeacherData() {
   const firstName = document.querySelector('#firstName');
   const lastName = document.querySelector('#lastName');
   const middleName = document.querySelector('#middleName');
   const gender = document.querySelector('#gender');
   const dob = document.querySelector('#dob');
   const email = document.querySelector('#email');
   const phone = document.querySelector('#phone');
   const address = document.querySelector('#address');
   const classDomain = document.querySelector('#class_domain');
   const classGroup = document.querySelector('#class_group');
   const classArm = document.querySelector('#class_arm');
   const subject = document.querySelector('#availableSubjects');

   function getData() {

      let data = {
         fName: firstName.value.trim(),
         lName: lastName.value.trim(),
         dob: dob.value,
         gender: gender.value,
         phone: phone.value.trim(),
         address: address.value,
         class_domain: classDomain.value,
         class_group: classGroup.value,
         class_arm: classArm.value,
         subject_id: subject.value
      }

      if (middleName.value.trim()) {
         data = { ...data, mName: middleName.value.trim() };
      }

      if (email.value.trim()) {
         data = { ...data, email: email.value.trim() };
      }
      // M!iLpH!9 => STF260001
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
      subject.value = '';
      classGroup.value = '';
      classDomain.value = '';
      classArm.value = '';
   }

   return { getData, clearInput };
}

function updateDialogueBox(t) {

   openDialog([
      { name: 'n_fName', label: 'First name', value: t.fName },
      { name: 'n_lName', label: 'Last name', value: t.lName },
      { name: 'n_mName', label: 'Middle name', value: t.mName },
      { name: 'n_gender', label: 'Gender', value: t.gender, options: genders },
      { name: 'n_dob', label: 'Date of birth', type: 'date', value: t.dob },
      { name: 'n_email', label: 'Email', type: 'email', value: t.email },
      { name: 'n_phone', label: 'Phone (234...)', type: 'tel', value: t.phone },
      { name: 'n_address', label: 'Contact address', value: t.contact_address },
      ...classFields,
      { name: 'n_subjectDivision', label: 'Subject division', options: [] },
      { name: 'n_availableSubjects', label: 'Subject', options: [] }
   ], 'Update teacher');
}

function getUpdateData() {

   return {
      ...readValues(['fName', 'lName', 'mName', 'gender', 'dob', 'email', 'phone', 'address', 'class_domain', 'class_group', 'class_arm']),
      subject_id: document.querySelector('#n_availableSubjects').value
   };
}

function setEventListener() {

   document.querySelector('body').addEventListener('click', async (event) => {

      if (event.target.closest('#staffRows, [data-staff]')) return;

      const box = document.querySelector('.box_overlay');

      if (event.target.tagName !== 'BUTTON') return;

      if (event.target.textContent === 'Download data') {

         window.location.href = `http://127.0.0.1:5000/api/teacher/${event.target.id}`
      }
      if (event.target.textContent === 'Delete') {

         await deleteData(event.target.id);
      }
      if (event.target.textContent === 'Edit') {

         const teachers = await getAllTeachers((err) => createNotification('teachersAlert', err.message, 'error'));
         const record = teachers.find(t => t.staff_id === event.target.id);

         updateDialogueBox(record);
         document.querySelector('#update_box').className = event.target.id;

         await selectClass(record.domain_id, record.group_id, record.arm_id);
         await loadSubject('n_subjectDivision', 'n_availableSubjects');

         const division = document.querySelector('#n_subjectDivision');
         division.value = record.domain_id || '';
         await division.oninput();
         document.querySelector('#n_availableSubjects').value = record.subject_id || '';
      }

      if (event.target.id.toLowerCase() === 'update') {

         const update = getUpdateData();

         await updateData(event.target.parentElement.parentElement.className, update);
      }

      if (event.target.id.toLowerCase() === 'abort') {

         document.body.removeChild(box)
      }
   });
}

function initTeacherSearch() {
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