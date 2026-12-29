import { getDomain, getGroup, getArm } from "./utils/admin.utils.js";
import { loadClass } from "./utils.js";

// fields: { name, label, value, type, options } or { title }
function openDialog(fields, saveLabel) {

    const overlay = document.createElement('div');
    overlay.className = 'box_overlay';
    const box = document.createElement('div');
    box.id = 'update_box';

    for (let f of fields) {
        if (f.title) {
            const title = document.createElement('h3');
            title.textContent = f.title;
            title.style.gridColumn = '1 / -1';
            box.appendChild(title);
            continue;
        }

        const wrap = document.createElement('div');
        wrap.className = 'field';
        const label = document.createElement('label');
        label.htmlFor = f.name;
        label.textContent = f.label;
        const input = document.createElement(f.options ? 'select' : 'input');
        input.id = f.name;

        if (f.options) {
            input.add(new Option(`Select ${f.label.toLowerCase()}`, ''));
            f.options.forEach(([value, text]) => input.add(new Option(text, value)));
        } else {
            input.type = f.type || 'text';
        }

        input.value = f.value || '';
        wrap.append(label, input);
        box.appendChild(wrap);
    }

    box.insertAdjacentHTML('beforeend', `
        <p id="dialogAlert" style="grid-column: 1 / -1;"></p>
        <div class="form-actions">
            <button type="button" class="btn btn-primary" id="update">${saveLabel}</button>
            <button type="button" class="btn btn-secondary" id="abort">Cancel</button>
        </div>
    `);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
}

async function selectClass(domain_id, group_id, arm_id) {

    await loadClass('n_class_domain', 'n_class_group', 'n_class_arm');
    const domain = document.querySelector('#n_class_domain');
    const group = document.querySelector('#n_class_group');

    domain.value = domain_id || '';
    await domain.oninput();
    group.value = group_id || '';
    await group.oninput();
    document.querySelector('#n_class_arm').value = arm_id || '';
}

// empty optional values are left out, the backend rejects empty strings
function readValues(names, prefix = 'n_') {

    const data = {};
    for (let name of names) {
        const value = document.querySelector(`#${prefix}${name}`).value.trim();
        if (value) data[name] = value;
    }
    return data;
}

const classFields = [
    { name: 'n_class_domain', label: 'Class domain', options: [] },
    { name: 'n_class_group', label: 'Class group', options: [] },
    { name: 'n_class_arm', label: 'Class arm', options: [] }
];

const genders = [['M', 'Male'], ['F', 'Female']];

export { openDialog, selectClass, readValues, classFields, genders };
