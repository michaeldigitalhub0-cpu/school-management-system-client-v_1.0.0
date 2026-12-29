// File: finance.js - Bursar and principal pages: one loader per page, chosen by the file name

import { getList, createItem, updateItem, removeItem, voidPayment } from "./services/bursary_services/finance.service.js";
import { createNotification, getCurrentDate } from "./utils.js";
import { openDialog, readValues } from "./dialog.js";

const page = window.location.pathname.split('/').pop().replace('.html', '');
const money = (value) => `₦${Number(value || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;
const sum = (list, key) => list.reduce((total, item) => total + Number(item[key]), 0);
const button = (action, id, text) => `<button type="button" class="btn btn-primary btn-sm" data-action="${action}" data-id="${id}">${text}</button>`;
let records = [];
const isPrincipal = window.location.pathname.includes('principal-pages');

// cells are text, so names typed by users can never run as HTML
// Draws the table body
function renderRows(data, toCells, toButtons) {

    const body = document.querySelector('#rows');
    const columns = body.parentElement.querySelectorAll('th').length;

    if (data.length === 0) {
        body.innerHTML = `<tr><td colspan="${columns}"><div class="empty-state">No records yet.</div></td></tr>`;
        return;
    }

    body.replaceChildren(...data.map(item => {
        const row = document.createElement('tr');
        toCells(item).forEach(value => row.insertCell().textContent = value ?? '-');
        if (toButtons) row.insertCell().innerHTML = toButtons(item);
        return row;
    }));
}

function fillSelect(id, list, toOption) {

    const select = document.querySelector(`#${id}`);
    if (!select) return;
    select.length = 1;
    list.forEach(item => select.add(new Option(...toOption(item))));
}

// Shared response handler: show errors, or reload the page data
function result(form) {

    return async (err, data) => {

        if (err) return createNotification('pageAlert', err.message, 'error');

        form?.reset();
        await loadPage();
        createNotification('pageAlert', data.message, 'success');
    };
}

const loaders = {
    async fees() {
        const { groups } = await getList('/options');
        records = await getList('/balances');

        fillSelect('group_id', groups, g => [g.group_name, g.group_id]);
        fillSelect('balance_key', records.filter(r => Number(r.balance) > 0),
            r => [`${r.full_name} - ${r.fee_name}, ${r.term} term ${r.school_session} (${money(r.balance)})`, `${r.student_id}|${r.fee_id}`]);
        renderRows(records, r => [r.full_name, r.group_name, r.fee_name, r.school_session, r.term,
        money(r.amount_due), money(r.total_paid), money(r.balance), r.payment_status]);
    },

    async 'payment-history'() {
        renderRows(await getList('/student/payments'),
            p => [p.payment_date, p.full_name, p.fee_name, money(p.amount_paid), p.method, p.reference, p.is_void ? `Voided: ${p.void_reason}` : 'Valid'],
            p => p.is_void ? '' : button('void', p.payment_id, 'Void'));
    },

    async payroll() {
        const { staff } = await getList('/options');
        const names = new Map(staff.map(s => [s.staff_id, s.full_name]));
        records = staff;

        fillSelect('staff_id', staff, s => [s.full_name, s.staff_id]);
        renderRows(await getList('/staff/payroll/all'), p => [names.get(p.staff_id) || p.staff_id, p.payment_period,
        money(p.basic_salary), money(p.tax), money(p.bonus), money(p.net_payment), p.payment_date]);
    },

    async expenditure() {
        renderRows(await getList('/expenditure'),
            e => [e.date_incurred, e.category, e.vendor, money(e.amount)],
            isPrincipal ? null : e => button('delete', e.expenditure_id, 'Delete'));
    },

    async budget() {
        records = await getList('/budget');
        renderRows(records,
            b => [b.category, b.term, b.description, money(b.planned_amount), money(b.actual_amount)],
            b => button('edit', b.budget_id, 'Edit') + (isPrincipal ? '' : button('delete', b.budget_id, 'Delete')));
    },

    async reports() {
        const [balances, spent, budget, payroll] = await Promise.all(
            ['/balances', '/expenditure', '/budget', '/staff/payroll/all'].map(getList));

        renderRows([
            ['Fees expected', sum(balances, 'amount_due')],
            ['Fees collected', sum(balances, 'total_paid')],
            ['Fees outstanding', sum(balances, 'balance')],
            ['Payroll paid', sum(payroll, 'net_payment')],
            ['Expenditure', sum(spent, 'amount')],
            ['Budget planned', sum(budget, 'planned_amount')],
            ['Budget actual', sum(budget, 'actual_amount')]
        ], r => [r[0], money(r[1])]);
    },

    async dashboard() {
        const [balances, spent] = await Promise.all([getList('/balances'), getList('/expenditure')]);
        const set = (id, value) => document.querySelector(`#${id}`).textContent = money(value);

        set('statExpected', sum(balances, 'amount_due'));
        set('statCollected', sum(balances, 'total_paid'));
        set('statOutstanding', sum(balances, 'balance'));
        set('statSpent', sum(spent, 'amount'));
    }
};

async function loadPage() {

    try {
        await loaders[page]();
    } catch (error) {
        createNotification('pageAlert', error.message, 'error');
    }
}

const endpoints = {
    feeForm: '/student/fee/new',
    paymentForm: '/student/payment/new',
    payrollForm: '/staff/payroll',
    expenditureForm: '/expenditure',
    budgetForm: '/budget'
};

document.addEventListener('submit', async (event) => {

    event.preventDefault();
    const form = event.target;
    const data = Object.fromEntries([...new FormData(form)].filter(([, value]) => value !== ''));

    if (data.balance_key) {
        const [student_id, fee_id] = data.balance_key.split('|');
        delete data.balance_key;
        Object.assign(data, { student_id, fee_id: Number(fee_id) });
    }

    await createItem(endpoints[form.id], data, result(form));
});

document.addEventListener('change', (event) => {

    // the browser then refuses an amount above the balance
    if (event.target.id === 'balance_key') {
        const [student_id, fee_id] = event.target.value.split('|');
        const fee = records.find(r => r.student_id === student_id && String(r.fee_id) === fee_id);
        document.querySelector('#amount_paid').max = fee.balance;
    }

    if (page === 'payroll' && event.target.id === 'staff_id') {
        const member = records.find(s => s.staff_id === event.target.value);
        document.querySelector('#basic_salary').value = member.salary || '';
    }
});

const budgetKeys = ['category', 'term', 'planned_amount', 'actual_amount', 'description'];

document.addEventListener('click', async (event) => {

    const { action, id } = event.target.dataset;

    if (action === 'void') {
        const reason = prompt('Why are you voiding this payment?')?.trim();
        if (reason) await voidPayment({ payment_id: Number(id), reason }, result());
    }

    if (action === 'delete' && confirm('Delete this record?')) await removeItem(`/${page}/${id}`, result());

    if (action === 'edit') {
        const record = records.find(r => r.budget_id === id);
        openDialog(budgetKeys.map(key => ({ name: `n_${key}`, label: key.replace('_', ' '), value: record[key] })), 'Update budget');
        document.querySelector('#update_box').dataset.record = id;
    }

    if (event.target.id === 'abort') document.querySelector('.box_overlay').remove();

    if (event.target.id === 'update') {
        const recordID = document.querySelector('#update_box').dataset.record;

        await updateItem(`/budget/${recordID}`, readValues(budgetKeys), async (err, data) => {

            if (err) return createNotification('dialogAlert', err.message, 'error');

            document.querySelector('.box_overlay').remove();
            await result()(null, data);
        });
    }
});

const today = document.querySelector('input[type="date"]');
if (today) today.value = getCurrentDate();

loadPage();