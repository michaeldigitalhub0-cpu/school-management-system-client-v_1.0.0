import { get, create, update, remove, clear_cache } from "./database/db.js";
import { getDomain } from "./utils/admin.utils.js";
import { createNotification } from "./utils.js";
import { openDialog, readValues, genders } from "./dialog.js";

const getList = (path) => get(path, (err, res) => err ? [] : res.data);

function addOption(id, text, value) {
    document.querySelector(`#${id}`).add(new Option(text, value));
}

const records = new Map();
const bursarKeys = ['fName', 'lName', 'mName', 'gender', 'dob', 'email', 'phone', 'address', 'salary'];
const labels = ['First name', 'Last name', 'Middle name', 'Gender', 'Date of birth', 'Email', 'Phone (234...)', 'Contact address', 'Salary'];

async function openEdit(key) {

    const record = records.get(key);
    let fields;

    if (key.startsWith('/principal')) {
        const domains = await getDomain();
        fields = [{
            name: 'n_class_domain', label: 'Class domain',
            options: domains.map(d => [d.domain_id, d.domain_name.toUpperCase()]),
            value: domains.find(d => d.domain_name === record.domain_name)?.domain_id
        }];
    } else {
        const values = { ...record, address: record.contact_address };
        fields = bursarKeys.map((name, i) => ({
            name: `n_${name}`, label: labels[i], value: values[name],
            type: name === 'dob' ? 'date' : name === 'salary' ? 'number' : 'text',
            options: name === 'gender' ? genders : null
        }));
    }

    openDialog(fields, 'Update');
    document.querySelector('#update_box').dataset.staff = key;
}

async function renderStaff() {

    const [bursars, principals] = await Promise.all([getList('/bursary/all'), getList('/principal/all')]);
    records.clear();
    bursars.forEach(b => records.set(`/bursary/${b.staff_id}`, b));
    principals.forEach(p => records.set(`/principal/${p.staff_id}`, p));

    const staff = [
        ...bursars.map(b => [b.staff_id, `${b.lName} ${b.fName}`, 'Bursar', 'bursary']),
        ...principals.map(p => [p.staff_id, p.full_name, `Principal (${p.domain_name || 'none'})`, 'principal'])
    ];

    document.querySelector('#staffRows').replaceChildren(...staff.map(([id, name, position, path]) => {
        const row = document.createElement('tr');
        [id, name, position].forEach(value => row.insertCell().textContent = value);
        row.insertCell().innerHTML = `<button type="button" class="btn btn-primary btn-sm" data-edit="/${path}/${id}">Edit</button> <button type="button" class="btn btn-primary btn-sm" data-remove="/${path}/${id}">Remove</button>`;
        return row;
    }));
}

const done = (form) => async (err, data) => {

    if (err) return createNotification('teachersAlert', err.message, 'error');

    form?.reset();
    clear_cache();
    await renderStaff();
    createNotification('teachersAlert', data.message, 'success');

    // shown once, so the admin can copy it
    if (data.data?.password) {
        document.querySelector('#credentials').textContent = `ID: ${data.data.staff_id}, password: ${data.data.password}`;
    }
};

document.addEventListener('submit', async (event) => {

    const form = event.target;
    if (form.id !== 'bursarForm' && form.id !== 'principalForm') return;

    event.preventDefault();
    const data = Object.fromEntries([...new FormData(form)].filter(([, value]) => value !== ''));
    await create(form.id === 'bursarForm' ? '/bursary/new' : '/principal/new', data, done(form));
});

document.addEventListener('click', async (event) => {

    const box = event.target.closest('#update_box[data-staff]');

    if (event.target.dataset.edit) await openEdit(event.target.dataset.edit);

    if (box && event.target.id === 'abort') box.parentElement.remove();

    if (box && event.target.id === 'update') {
        const key = box.dataset.staff;
        const data = readValues(key.startsWith('/principal') ? ['class_domain'] : bursarKeys);

        await update(key, data, async (err, res) => {

            if (err) return createNotification('dialogAlert', err.message, 'error');

            box.parentElement.remove();
            await done()(null, res);
        });
    }

    const path = event.target.dataset.remove;
    if (path && confirm('Remove this person from the position?')) await remove(path, done());
});

(await getList('/teacher/all')).forEach(t => addOption('p_staff', `${t.lName} ${t.fName}`, t.staff_id));
(await getDomain()).forEach(d => addOption('p_domain', d.domain_name.toUpperCase(), d.domain_id));
renderStaff();
