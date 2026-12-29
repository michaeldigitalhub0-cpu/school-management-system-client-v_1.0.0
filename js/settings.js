// File: settings.js - Page script for settings: loads data and handles user actions

import { get, update, clear_cache } from "./database/db.js";
import { createNotification, renderNavByRole } from "./utils.js";

renderNavByRole(sessionStorage.getItem('role'));

function getData() {

    const value = (id) => document.querySelector(`#${id}`).value.trim();

    return {
        contact: value('contact'),
        currentPassword: value('currentPassword'),
        newPassword: value('newPassword'),
        confirmPassword: value('confirmPassword')
    }
}

// the same request works for every role
async function setDetails() {

    await get('/auth/me', (err, res) => {

        if (err) return createNotification('settingsAlert', err.message, 'error');

        const { user_id, full_name, user_role, phone } = res.data;

        document.querySelector('#detailID').value = user_id;
        document.querySelector('#detailName').value = full_name;
        document.querySelector('#detailRole').value = user_role;
        document.querySelector('#detailContact').value = phone || '';
        document.querySelector('#summaryName').textContent = full_name;
        document.querySelector('#summaryMeta').textContent = `${user_role} - ${user_id}`;
        document.querySelector('#settingsAvatar').textContent = full_name.charAt(0);
    });
}

setDetails()

async function updateData(data) {

    await update('/auth/me', data, async (err, res) => {

        if (err) return createNotification('settingsAlert', err.message, 'error');

        clear_cache();
        document.querySelectorAll('form').forEach(form => form.reset());
        await setDetails();
        createNotification('settingsAlert', res.message, 'success');
    });
}

document.querySelectorAll('form').forEach(el => el.addEventListener('submit', (e) => {
    e.preventDefault();

}))

document.querySelector('#saveContactBtn').onclick = async () => {

    const { contact } = getData();

    if (!contact)
        return createNotification('settingsAlert', 'No contact data provided', 'error');

    // 080... is saved as 23480..., the form the backend expects
    const phone = contact.replace(/^0(?=\d{10}$)/, '234');

    if (!(/^\d{13}$/.test(phone)))
        return createNotification('settingsAlert', 'Invalid contact', 'error')

    await updateData({ phone });

};

document.querySelector('#savePasswordBtn').onclick = async () => {

    const { currentPassword, newPassword, confirmPassword } = getData();

    if (!currentPassword)
        return createNotification('settingsAlert', 'Provide current password', 'error');

    if (!newPassword)
        return createNotification('settingsAlert', 'Provide new password', 'error');

    if (!confirmPassword)
        return createNotification('settingsAlert', 'Enter new password again', 'error');

    if (newPassword.length < 8 || /\s/.test(newPassword))
        return createNotification('settingsAlert', 'Password needs at least 8 characters and no spaces', 'error');

    if (confirmPassword !== newPassword)
        return createNotification('settingsAlert', 'Password does not match', 'error')

    await updateData({ newPassword, currentPassword });
};

document.querySelector('#showPasswords').onchange = () => {

    const status = document.querySelector('#showPasswords').checked;

    const currentPassword = document.querySelector('#currentPassword');
    const newPassword = document.querySelector('#newPassword');
    const confirmPassword = document.querySelector('#confirmPassword');

    if (status) {
        currentPassword.setAttribute('type', 'text');
        newPassword.setAttribute('type', 'text');
        confirmPassword.setAttribute('type', 'text');

    } else {
        currentPassword.setAttribute('type', 'password');
        newPassword.setAttribute('type', 'password');
        confirmPassword.setAttribute('type', 'password');
    }
}